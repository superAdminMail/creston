import { InsurancePolicyStatus } from "@/generated/prisma";

import { prisma } from "@/lib/prisma";
import { logAuditEvent } from "@/lib/audit/logAuditEvent";

type ExpireInsurancePoliciesResult = {
  success: boolean;
  processed: number;
  expired: number;
  skipped: number;
  failed: number;
};

export async function expireInsurancePolicies(): Promise<ExpireInsurancePoliciesResult> {
  const now = new Date();

  let expired = 0;
  let skipped = 0;
  let failed = 0;

  try {
    const policies = await prisma.insurancePolicy.findMany({
      where: {
        status: InsurancePolicyStatus.ACTIVE,
        coverageEndsAt: {
          lte: now,
        },
      },
      select: {
        id: true,
        policyNumber: true,
        coverageEndsAt: true,
        investorProfile: {
          select: {
            userId: true,
          },
        },
        insurancePlan: {
          select: {
            name: true,
          },
        },
      },
    });

    for (const policy of policies) {
      try {
        const wasExpired = await prisma.$transaction(async (tx) => {
          const updated = await tx.insurancePolicy.updateMany({
            where: {
              id: policy.id,
              status: InsurancePolicyStatus.ACTIVE,
              coverageEndsAt: {
                lte: now,
              },
            },
            data: {
              status: InsurancePolicyStatus.EXPIRED,
              expiredAt: now,
            },
          });

          if (updated.count !== 1) {
            return false;
          }

          await logAuditEvent({
            actorUserId: null,
            action: "insurance-policy.expired",
            entityType: "InsurancePolicy",
            entityId: policy.id,
            description: `Insurance policy "${policy.policyNumber}" expired after its coverage period ended.`,
            metadata: {
              policyNumber: policy.policyNumber,
              previousStatus: InsurancePolicyStatus.ACTIVE,
              newStatus: InsurancePolicyStatus.EXPIRED,
              coverageEndsAt: policy.coverageEndsAt?.toISOString() ?? null,
              expiredAt: now.toISOString(),
              source: "system",
            },
            db: tx,
          });

          const notificationKey = `insurance-policy-expired:${policy.id}`;

          await tx.notification.upsert({
            where: {
              key: notificationKey,
            },
            create: {
              userId: policy.investorProfile.userId,
              type: "INSURANCE_POLICY_EXPIRED",
              key: notificationKey,
              title: "Insurance coverage has expired",
              message: `Your ${policy.insurancePlan.name} insurance policy (${policy.policyNumber}) has reached the end of its coverage period.`,
              link: "/account/dashboard/user/insurance",
              metadata: {
                insurancePolicyId: policy.id,
                policyNumber: policy.policyNumber,
                insurancePlanName: policy.insurancePlan.name,
                status: InsurancePolicyStatus.EXPIRED,
                expiredAt: now.toISOString(),
              },
            },
            update: {
              title: "Insurance coverage has expired",
              message: `Your ${policy.insurancePlan.name} insurance policy (${policy.policyNumber}) has reached the end of its coverage period.`,
              link: "/account/dashboard/user/insurance",
              read: false,
              metadata: {
                insurancePolicyId: policy.id,
                policyNumber: policy.policyNumber,
                insurancePlanName: policy.insurancePlan.name,
                status: InsurancePolicyStatus.EXPIRED,
                expiredAt: now.toISOString(),
              },
            },
          });

          return true;
        });

        if (wasExpired) {
          expired += 1;
        } else {
          skipped += 1;
        }
      } catch (error) {
        failed += 1;
        console.error(
          `Failed to expire insurance policy ${policy.policyNumber}:`,
          error,
        );
      }
    }

    return {
      success: failed === 0,
      processed: policies.length,
      expired,
      skipped,
      failed,
    };
  } catch (error) {
    console.error("Insurance policy expiry service error:", error);

    return {
      success: false,
      processed: expired + skipped + failed,
      expired,
      skipped,
      failed: failed + 1,
    };
  }
}
