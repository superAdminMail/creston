"use server";

import { revalidatePath } from "next/cache";
import { Prisma, FileAssetType, FileAssetVisibility } from "@/generated/prisma";

import { logAuditEvent } from "@/lib/audit/logAuditEvent";
import { getFriendlyServerError } from "@/lib/forms/actionState";
import { requireDashboardRoleAccess } from "@/lib/permissions/requireDashboardRoleAccess";
import { prisma } from "@/lib/prisma";
import {
  insurancePlanCreateSchema,
  insurancePolicyDocumentSchema,
  type InsurancePolicyDocumentInput,
} from "@/lib/zodValidations/insurancePlan";

export type UpdateInsurancePlanActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  planId?: string;
};

function parseContentItems(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value.trim() === "") {
    return [];
  }

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function parsePolicyDocument(
  value: FormDataEntryValue | null,
): InsurancePolicyDocumentInput | null {
  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }

  if (value.trim() === "{}") {
    return null;
  }

  try {
    const parsed = insurancePolicyDocumentSchema.safeParse(JSON.parse(value));

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function getFormValues(formData: FormData) {
  return {
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    description: String(formData.get("description") ?? ""),

    providerId: String(formData.get("providerId") ?? ""),
    providerName: String(formData.get("providerName") ?? ""),

    sortOrder: String(formData.get("sortOrder") ?? "0"),

    productTypes: formData.getAll("productTypes").map(String),

    premiumCalculation: String(formData.get("premiumCalculation") ?? ""),
    fixedPremium: String(formData.get("fixedPremium") ?? ""),
    premiumRate: String(formData.get("premiumRate") ?? ""),
    minimumPremium: String(formData.get("minimumPremium") ?? ""),
    maximumPremium: String(formData.get("maximumPremium") ?? ""),

    currency: String(formData.get("currency") ?? "USD"),

    minimumEligibleAmount: String(formData.get("minimumEligibleAmount") ?? ""),
    maximumEligibleAmount: String(formData.get("maximumEligibleAmount") ?? ""),

    coverageDuration: String(formData.get("coverageDuration") ?? ""),
    coverageDurationDays: String(formData.get("coverageDurationDays") ?? ""),

    benefits: parseContentItems(formData.get("benefits")),
    exclusions: parseContentItems(formData.get("exclusions")),
    terms: parseContentItems(formData.get("terms")),

    termsVersion: String(formData.get("termsVersion") ?? ""),

    policyDocument: parsePolicyDocument(formData.get("policyDocument")),
  };
}

function toDecimal(value: string) {
  return value === "" ? null : new Prisma.Decimal(value);
}

function getPremiumValues(
  premiumCalculation: string,
  fixedPremium: string,
  premiumRate: string,
) {
  return {
    fixedPremium:
      premiumCalculation === "FIXED" ? toDecimal(fixedPremium) : null,

    premiumRate:
      premiumCalculation === "PERCENTAGE" ? toDecimal(premiumRate) : null,
  };
}

function isDuplicateSlugError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    (Array.isArray(error.meta?.target)
      ? error.meta.target.some((field) =>
          String(field).toLowerCase().includes("slug"),
        )
      : String(error.meta?.target ?? "")
          .toLowerCase()
          .includes("slug"))
  );
}

export async function updateInsurancePlanAction(
  _previousState: UpdateInsurancePlanActionState,
  formData: FormData,
): Promise<UpdateInsurancePlanActionState> {
  try {
    const { userId } = await requireDashboardRoleAccess([
      "ADMIN",
      "SUPER_ADMIN",
    ]);

    const planId = String(formData.get("planId") ?? "").trim();

    if (!planId) {
      return {
        status: "error",
        message: "The insurance plan ID is missing.",
      };
    }

    const formValues = getFormValues(formData);

    const policyDocumentField = formData.get("policyDocument");

    if (
      typeof policyDocumentField === "string" &&
      policyDocumentField.trim() !== "" &&
      policyDocumentField.trim() !== "{}" &&
      formValues.policyDocument === null
    ) {
      return {
        status: "error",
        message: "The uploaded policy document is invalid.",
      };
    }

    const parsed = insurancePlanCreateSchema.safeParse(formValues);

    if (!parsed.success) {
      return {
        status: "error",
        message:
          parsed.error.issues[0]?.message ??
          "Please review the insurance plan details.",
      };
    }

    const values = parsed.data;

    const [existingPlan, provider] = await Promise.all([
      prisma.insurancePlan.findUnique({
        where: { id: planId },
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          termsFileAssetId: true,
        },
      }),

      values.providerId
        ? prisma.insuranceProvider.findUnique({
            where: { id: values.providerId },
            select: {
              id: true,
              isActive: true,
            },
          })
        : Promise.resolve(null),
    ]);

    if (!existingPlan) {
      return {
        status: "error",
        message: "The insurance plan could not be found.",
      };
    }

    const duplicateSlug = await prisma.insurancePlan.findFirst({
      where: {
        slug: values.slug,
        id: {
          not: planId,
        },
      },
      select: {
        id: true,
      },
    });

    if (duplicateSlug) {
      return {
        status: "error",
        message: "An insurance plan with this slug already exists.",
      };
    }

    if (values.providerId && (!provider || !provider.isActive)) {
      return {
        status: "error",
        message: "The selected insurance provider is unavailable.",
      };
    }

    const premiumValues = getPremiumValues(
      values.premiumCalculation,
      values.fixedPremium,
      values.premiumRate,
    );

    const plan = await prisma.$transaction(
      async (tx) => {
        let termsFileAssetId = existingPlan.termsFileAssetId;

        if (values.policyDocument) {
          const document = values.policyDocument;

          const fileAsset = await tx.fileAsset.create({
            data: {
              fileName: document.name,
              originalName: document.name,
              mimeType: document.type,
              sizeBytes: document.size,
              storageKey: document.key,
              url: document.url,
              storageProvider: "UPLOADTHING",
              type: FileAssetType.DOCUMENT,
              visibility: FileAssetVisibility.PUBLIC,
              uploadedById: userId,
            },
            select: {
              id: true,
            },
          });

          termsFileAssetId = fileAsset.id;
        }

        return tx.insurancePlan.update({
          where: {
            id: planId,
          },
          data: {
            providerId: values.providerId || null,
            providerName: values.providerName || null,

            name: values.name,
            slug: values.slug,
            description: values.description || null,

            productTypes: values.productTypes,
            premiumCalculation: values.premiumCalculation,

            fixedPremium: premiumValues.fixedPremium,
            premiumRate: premiumValues.premiumRate,

            minimumPremium: toDecimal(values.minimumPremium),
            maximumPremium: toDecimal(values.maximumPremium),

            minimumEligibleAmount: toDecimal(values.minimumEligibleAmount),
            maximumEligibleAmount: toDecimal(values.maximumEligibleAmount),

            coverageDuration: values.coverageDuration,
            coverageDurationDays:
              values.coverageDuration === "FIXED_DAYS"
                ? Number(values.coverageDurationDays)
                : null,

            currency: values.currency,

            benefits: values.benefits as Prisma.InputJsonValue,
            exclusions: values.exclusions as Prisma.InputJsonValue,
            terms: values.terms as Prisma.InputJsonValue,

            termsVersion: values.termsVersion,
            termsFileAssetId,

            sortOrder: Number(values.sortOrder || 0),
          },
          select: {
            id: true,
            name: true,
            slug: true,
          },
        });
      },
      {
        maxWait: 10_000,
        timeout: 20_000,
      },
    );

    await logAuditEvent({
      actorUserId: userId,
      action: "insurance-plan.updated",
      entityType: "InsurancePlan",
      entityId: plan.id,
      description: `Updated insurance plan ${plan.name}.`,
      metadata: {
        name: plan.name,
        slug: plan.slug,
        previousName: existingPlan.name,
        previousSlug: existingPlan.slug,
        providerId: values.providerId || null,
        providerName: values.providerName || null,
        productTypes: values.productTypes,
        premiumCalculation: values.premiumCalculation,
        coverageDuration: values.coverageDuration,
        hasPolicyDocument: Boolean(values.policyDocument),
        status: existingPlan.status,
      },
    });

    revalidatePath("/account/dashboard/admin/insurance");
    revalidatePath("/account/dashboard/admin/insurance/plans");
    revalidatePath(`/account/dashboard/admin/insurance/plans/${planId}`);
    revalidatePath(`/account/dashboard/admin/insurance/plans/${planId}/edit`);

    return {
      status: "success",
      message: "Insurance plan updated successfully.",
      planId: plan.id,
    };
  } catch (error) {
    if (isDuplicateSlugError(error)) {
      return {
        status: "error",
        message: "An insurance plan with this slug already exists.",
      };
    }

    console.error("updateInsurancePlanAction error:", error);

    return {
      status: "error",
      message: getFriendlyServerError(
        error,
        "Unable to update this insurance plan right now.",
      ),
    };
  }
}
