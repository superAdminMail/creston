"use server";

import { revalidatePath } from "next/cache";
import { InsurancePlanStatus, Prisma } from "@/generated/prisma";

import { logAuditEvent } from "@/lib/audit/logAuditEvent";
import { getFriendlyServerError } from "@/lib/forms/actionState";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";
import { prisma } from "@/lib/prisma";

export type DeleteInsurancePlanActionResult = {
  ok: boolean;
  message: string;
  lifecycle?: "deleted" | "deactivated" | "blocked";
};

export async function deleteInsurancePlanAction(
  planId: string,
): Promise<DeleteInsurancePlanActionResult> {
  try {
    const { userId } = await requireDashboardRoleAccess([
      "ADMIN",
      "SUPER_ADMIN",
    ]);

    const normalizedPlanId = planId.trim();

    if (!normalizedPlanId) {
      return {
        ok: false,
        lifecycle: "blocked",
        message: "A valid insurance plan is required.",
      };
    }

    const plan = await prisma.insurancePlan.findUnique({
      where: { id: normalizedPlanId },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        _count: {
          select: {
            policies: true,
          },
        },
      },
    });

    if (!plan) {
      return {
        ok: false,
        lifecycle: "blocked",
        message: "This insurance plan could not be found.",
      };
    }

    if (plan.status === InsurancePlanStatus.ACTIVE) {
      const deactivation = await prisma.insurancePlan.updateMany({
        where: {
          id: normalizedPlanId,
          status: InsurancePlanStatus.ACTIVE,
        },
        data: {
          status: InsurancePlanStatus.INACTIVE,
        },
      });

      if (deactivation.count !== 1) {
        return {
          ok: false,
          lifecycle: "blocked",
          message: "This plan has changed. Refresh the page and try again.",
        };
      }

      try {
        await logAuditEvent({
          actorUserId: userId,
          action: "insurance-plan.deactivated",
          entityType: "InsurancePlan",
          entityId: plan.id,
          description: `Deactivated insurance plan ${plan.name}.`,
          metadata: {
            name: plan.name,
            slug: plan.slug,
            previousStatus: plan.status,
            policyCount: plan._count.policies,
          },
        });
      } catch (auditError) {
        console.error(
          "deleteInsurancePlanAction deactivation audit error:",
          auditError,
        );
      }

      revalidatePath("/account/dashboard/admin/insurance");
      revalidatePath("/account/dashboard/admin/insurance/plans");
      revalidatePath(`/account/dashboard/admin/insurance/plans/${plan.id}`);

      return {
        ok: true,
        lifecycle: "deactivated",
        message:
          "This plan has been deactivated. Existing records have been preserved.",
      };
    }

    if (
      plan.status !== InsurancePlanStatus.DRAFT &&
      plan.status !== InsurancePlanStatus.INACTIVE
    ) {
      return {
        ok: false,
        lifecycle: "blocked",
        message: "This insurance plan cannot be deleted in its current status.",
      };
    }

    if (plan._count.policies > 0) {
      return {
        ok: false,
        lifecycle: "blocked",
        message:
          "This plan has existing policies and cannot be permanently deleted. It remains inactive and its records are preserved.",
      };
    }

    const deletion = await prisma.insurancePlan.deleteMany({
      where: {
        id: normalizedPlanId,
        status: {
          in: [InsurancePlanStatus.DRAFT, InsurancePlanStatus.INACTIVE],
        },
        policies: {
          none: {},
        },
      },
    });

    if (deletion.count !== 1) {
      return {
        ok: false,
        lifecycle: "blocked",
        message:
          "This plan has changed or now has associated records. Refresh the directory and try again.",
      };
    }

    try {
      await logAuditEvent({
        actorUserId: userId,
        action: "insurance-plan.deleted",
        entityType: "InsurancePlan",
        entityId: plan.id,
        description: `Deleted insurance plan ${plan.name}.`,
        metadata: {
          name: plan.name,
          slug: plan.slug,
          previousStatus: plan.status,
          policyCount: plan._count.policies,
        },
      });
    } catch (auditError) {
      console.error("deleteInsurancePlanAction audit error:", auditError);
    }

    revalidatePath("/account/dashboard/admin/insurance");
    revalidatePath("/account/dashboard/admin/insurance/plans");

    return {
      ok: true,
      lifecycle: "deleted",
      message: "Insurance plan deleted successfully.",
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return {
        ok: false,
        lifecycle: "blocked",
        message:
          "This plan has associated records and cannot be permanently deleted.",
      };
    }

    console.error("deleteInsurancePlanAction error:", error);

    return {
      ok: false,
      lifecycle: "blocked",
      message: getFriendlyServerError(
        error,
        "Unable to process this insurance plan right now.",
      ),
    };
  }
}
