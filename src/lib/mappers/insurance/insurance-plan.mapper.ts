import { Prisma } from "@/generated/prisma";

import type {
  InsurancePlanDTO,
  InsurancePlanStatusDTO,
  InsurancePolicyStatusDTO,
  InsurancePremiumCalculationDTO,
  InsuranceCoverageDurationDTO,
  InsuranceProductTypeDTO,
  InsurancePlanContentDTO,
  InsurancePlanTermDTO,
} from "@/lib/types/insurance/insurance-plan.dto";

export const insurancePlanDetailsSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  productTypes: true,
  providerName: true,
  premiumCalculation: true,
  fixedPremium: true,
  premiumRate: true,
  minimumPremium: true,
  maximumPremium: true,
  minimumEligibleAmount: true,
  maximumEligibleAmount: true,
  coverageDuration: true,
  coverageDurationDays: true,
  currency: true,
  benefits: true,
  exclusions: true,
  terms: true,
  termsVersion: true,
  termsFileAssetId: true,
  termsFile: {
    select: {
      id: true,
      url: true,
    },
  },
  status: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,

  provider: {
    select: {
      id: true,
      name: true,
      legalName: true,
      country: true,
      website: true,
      supportEmail: true,
      claimsEmail: true,
      isActive: true,
    },
  },

  _count: {
    select: {
      policies: true,
    },
  },

  policies: {
    orderBy: {
      createdAt: "desc",
    },
    take: 10,
    select: {
      id: true,
      policyNumber: true,
      status: true,
      premiumAmount: true,
      coverageAmount: true,
      currency: true,
      coverageStartsAt: true,
      coverageEndsAt: true,
      createdAt: true,
      investorProfile: {
        select: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.InsurancePlanSelect;

export type InsurancePlanDetailsRecord = Prisma.InsurancePlanGetPayload<{
  select: typeof insurancePlanDetailsSelect;
}>;

function decimalToNumber(value: Prisma.Decimal | null): number | null {
  return value?.toNumber() ?? null;
}

function parseContentArray(
  value: Prisma.JsonValue | null,
): InsurancePlanContentDTO[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (typeof item === "string") {
      return [
        {
          title: item,
          description: "",
        },
      ];
    }

    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      return [];
    }

    const title = item.title;
    const description = item.description;

    if (typeof title !== "string" || typeof description !== "string") {
      return [];
    }

    return [{ title, description }];
  });
}

function parseTerms(value: Prisma.JsonValue | null): InsurancePlanTermDTO[] {
  return parseContentArray(value);
}

export function mapInsurancePlanToDTO(
  plan: InsurancePlanDetailsRecord,
): InsurancePlanDTO {
  return {
    id: plan.id,
    name: plan.name,
    slug: plan.slug,
    description: plan.description,

    productTypes: plan.productTypes as InsuranceProductTypeDTO[],

    premium: {
      calculation: plan.premiumCalculation as InsurancePremiumCalculationDTO,
      fixedAmount: decimalToNumber(plan.fixedPremium),
      rate: decimalToNumber(plan.premiumRate),
      minimum: decimalToNumber(plan.minimumPremium),
      maximum: decimalToNumber(plan.maximumPremium),
      currency: plan.currency,
    },

    eligibility: {
      minimumAmount: decimalToNumber(plan.minimumEligibleAmount),
      maximumAmount: decimalToNumber(plan.maximumEligibleAmount),
    },

    coverage: {
      duration: plan.coverageDuration as InsuranceCoverageDurationDTO,
      durationDays: plan.coverageDurationDays,
    },

    benefits: parseContentArray(plan.benefits),
    exclusions: parseContentArray(plan.exclusions),

    terms: {
      version: plan.termsVersion,
      items: parseTerms(plan.terms),
      fileAttached: Boolean(plan.termsFileAssetId),
    },

    status: plan.status as InsurancePlanStatusDTO,
    sortOrder: plan.sortOrder,

    provider: plan.provider
      ? {
          id: plan.provider.id,
          name: plan.provider.name,
          legalName: plan.provider.legalName,
          country: plan.provider.country,
          website: plan.provider.website,
          supportEmail: plan.provider.supportEmail,
          claimsEmail: plan.provider.claimsEmail,
          isActive: plan.provider.isActive,
        }
      : null,

    providerName: plan.providerName,

    statistics: {
      totalPolicies: plan._count.policies,
      activePolicies: plan.policies.filter(
        (policy) => policy.status === "ACTIVE",
      ).length,
    },

    policies: plan.policies.map((policy) => ({
      id: policy.id,
      policyNumber: policy.policyNumber,
      status: policy.status as InsurancePolicyStatusDTO,
      premiumAmount: policy.premiumAmount.toNumber(),
      coverageAmount: policy.coverageAmount.toNumber(),
      currency: policy.currency,
      coverageStartDate: policy.coverageStartsAt?.toISOString() ?? null,
      coverageEndDate: policy.coverageEndsAt?.toISOString() ?? null,
      createdAt: policy.createdAt.toISOString(),
      customer: {
        name: policy.investorProfile.user.name,
        email: policy.investorProfile.user.email,
      },
    })),

    createdAt: plan.createdAt.toISOString(),
    updatedAt: plan.updatedAt.toISOString(),
  };
}
