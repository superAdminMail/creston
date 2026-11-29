import { z } from "zod";

export const insuranceClaimSettlementSchema = z.object({
  claimId: z.string().trim().min(1, "Claim ID is required."),
  settlementReference: z
    .string()
    .trim()
    .min(1, "Settlement reference is required.")
    .max(120, "Settlement reference cannot exceed 120 characters."),
  settledAmount: z
    .string()
    .trim()
    .min(1, "Settlement amount is required.")
    .refine(
      (value) =>
        /^\d+(\.\d{1,2})?$/.test(value) &&
        Number.isFinite(Number(value)) &&
        Number(value) > 0,
      "Enter a valid positive settlement amount with up to two decimal places.",
    ),
});

export type InsuranceClaimSettlementInput = z.infer<
  typeof insuranceClaimSettlementSchema
>;
