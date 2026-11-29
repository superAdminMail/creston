import { z } from "zod";

export const insuranceClaimReviewSchema = z
  .object({
    claimId: z.string().trim().min(1, "Claim ID is required."),

    status: z.enum([
      "UNDER_REVIEW",
      "ADDITIONAL_INFORMATION_REQUIRED",
      "APPROVED",
      "REJECTED",
    ]),

    approvedAmount: z.string().trim().optional().default(""),

    decisionReason: z.string().trim().optional().default(""),
  })
  .superRefine((data, ctx) => {
    const requiresReason = [
      "ADDITIONAL_INFORMATION_REQUIRED",
      "APPROVED",
      "REJECTED",
    ].includes(data.status);

    if (requiresReason && !data.decisionReason) {
      ctx.addIssue({
        code: "custom",
        path: ["decisionReason"],
        message: "A decision reason is required for this action.",
      });
    }

    if (data.status === "APPROVED") {
      if (!data.approvedAmount) {
        ctx.addIssue({
          code: "custom",
          path: ["approvedAmount"],
          message: "An approved amount is required.",
        });
      } else {
        const amount = Number(data.approvedAmount);

        if (
          !Number.isFinite(amount) ||
          amount <= 0 ||
          !/^\d+(\.\d{1,2})?$/.test(data.approvedAmount)
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["approvedAmount"],
            message:
              "Enter a valid positive amount with up to two decimal places.",
          });
        }
      }
    } else if (data.approvedAmount) {
      const amount = Number(data.approvedAmount);

      if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !/^\d+(\.\d{1,2})?$/.test(data.approvedAmount)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["approvedAmount"],
          message:
            "Enter a valid positive amount with up to two decimal places.",
        });
      }
    }
  });

export type InsuranceClaimReviewInput = z.infer<
  typeof insuranceClaimReviewSchema
>;
