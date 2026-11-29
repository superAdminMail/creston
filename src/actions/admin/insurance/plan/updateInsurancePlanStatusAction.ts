"use server";

import { revalidatePath } from "next/cache";
import { InsurancePlanStatus, InsurancePolicyStatus } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { logAuditEvent } from "@/lib/audit/logAuditEvent";
import { getFriendlyServerError } from "@/lib/forms/actionState";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";

export type UpdateInsurancePlanStatusActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

const allowedStatuses = [
  InsurancePlanStatus.ACTIVE,
  InsurancePlanStatus.INACTIVE,
  InsurancePlanStatus.ARCHIVED,
] as const;

export async function updateInsurancePlanStatusAction(
  _previousState: UpdateInsurancePlanStatusActionState,
  formData: FormData,
): Promise<UpdateInsurancePlanStatusActionState> {
  try {
    const access = await requireDashboardRoleAccess(["ADMIN", "SUPER_ADMIN"]);

    const planId = String(formData.get("planId") ?? "").trim();
    const requestedStatus = String(formData.get("status") ?? "").trim();

    if (!planId) {
      return {
        status: "error",
        message: "Insurance plan ID is required.",
      };
    }

    if (
      !allowedStatuses.includes(
        requestedStatus as (typeof allowedStatuses)[number],
      )
    ) {
      return {
        status: "error",
        message: "Invalid insurance plan status.",
      };
    }

    const status = requestedStatus as InsurancePlanStatus;

    const plan = await prisma.insurancePlan.findUnique({
      where: { id: planId },
      select: {
        id: true,
        name: true,
        status: true,
        productTypes: true,
        premiumCalculation: true,
        fixedPremium: true,
        premiumRate: true,
        providerId: true,
        termsVersion: true,
        terms: true,
        provider: {
          select: {
            isActive: true,
          },
        },
      },
    });

    if (!plan) {
      return {
        status: "error",
        message: "Insurance plan could not be found.",
      };
    }

    if (plan.status === InsurancePlanStatus.ARCHIVED) {
      return {
        status: "error",
        message: "Archived insurance plans cannot be modified.",
      };
    }

    if (plan.status === status) {
      return {
        status: "error",
        message: `This plan is already ${status.toLowerCase()}.`,
      };
    }

    if (status === InsurancePlanStatus.ACTIVE) {
      if (plan.productTypes.length === 0) {
        return {
          status: "error",
          message:
            "Add at least one eligible product before activating this plan.",
        };
      }

      if (
        plan.premiumCalculation === "FIXED" &&
        (!plan.fixedPremium || plan.fixedPremium.lessThanOrEqualTo(0))
      ) {
        return {
          status: "error",
          message:
            "Configure a valid fixed premium before activating this plan.",
        };
      }

      if (
        plan.premiumCalculation === "PERCENTAGE" &&
        (!plan.premiumRate || plan.premiumRate.lessThanOrEqualTo(0))
      ) {
        return {
          status: "error",
          message:
            "Configure a valid premium rate before activating this plan.",
        };
      }

      if (
        plan.premiumCalculation === "PROVIDER_QUOTE" &&
        (!plan.providerId || !plan.provider?.isActive)
      ) {
        return {
          status: "error",
          message:
            "An active insurance provider is required for quote-based plans.",
        };
      }

      if (
        !plan.termsVersion ||
        !Array.isArray(plan.terms) ||
        plan.terms.length === 0
      ) {
        return {
          status: "error",
          message:
            "Add a terms version and at least one term before activating this plan.",
        };
      }
    }

    if (status === InsurancePlanStatus.ARCHIVED) {
      const activePolicies = await prisma.insurancePolicy.count({
        where: {
          insurancePlanId: planId,
          status: InsurancePolicyStatus.ACTIVE,
        },
      });

      if (activePolicies > 0) {
        return {
          status: "error",
          message:
            "This plan cannot be archived while active policies are attached to it. Deactivate the plan instead.",
        };
      }
    }

    const updatedPlan = await prisma.insurancePlan.update({
      where: { id: planId },
      data: { status },
      select: {
        id: true,
        name: true,
        status: true,
      },
    });

    await logAuditEvent({
      actorUserId: access.userId,
      action: "insurance-plan.status-updated",
      entityType: "InsurancePlan",
      entityId: updatedPlan.id,
      description: `Updated insurance plan "${updatedPlan.name}" from ${plan.status} to ${updatedPlan.status}.`,
      metadata: {
        planName: updatedPlan.name,
        previousStatus: plan.status,
        newStatus: updatedPlan.status,
      },
    });

    revalidatePath("/account/dashboard/admin/insurance");
    revalidatePath("/account/dashboard/admin/insurance/plans");
    revalidatePath(`/account/dashboard/admin/insurance/plans/${planId}`);

    return {
      status: "success",
      message: `Insurance plan ${status.toLowerCase()} successfully.`,
    };
  } catch (error) {
    console.error("Update insurance plan status error:", error);

    return {
      status: "error",
      message: getFriendlyServerError(
        error,
        "Unable to update the insurance plan status.",
      ),
    };
  }
}
