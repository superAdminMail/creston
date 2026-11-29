import { z } from "zod";

const optionalAmountSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" ||
      (/^\d+(?:\.\d+)?$/.test(value) &&
        Number.isFinite(Number(value)) &&
        Number(value) >= 0),
    "Enter a valid non-negative amount.",
  );

const optionalIntegerSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" ||
      (/^\d+$/.test(value) && Number.isSafeInteger(Number(value))),
    "Enter a valid whole number.",
  );

const insurancePlanContentItemSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must contain at least 2 characters.")
    .max(120, "Title cannot exceed 120 characters."),

  description: z
    .string()
    .trim()
    .min(5, "Description must contain at least 5 characters.")
    .max(2000, "Description cannot exceed 2000 characters."),
});

export const insurancePolicyDocumentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Policy document name is required.")
    .max(255, "Document name cannot exceed 255 characters."),

  key: z.string().trim().min(1, "Policy document storage key is required."),

  url: z.string().trim().url("Enter a valid policy document URL."),

  type: z.literal("application/pdf"),

  size: z
    .number()
    .int()
    .positive("Policy document size must be greater than zero.")
    .max(20 * 1024 * 1024, "Policy document cannot exceed 20MB."),
});

export const insurancePlanCreateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Plan name must contain at least 2 characters.")
      .max(120, "Plan name cannot exceed 120 characters."),

    slug: z
      .string()
      .trim()
      .min(2, "Plan slug is required.")
      .max(140)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Use lowercase letters, numbers and hyphens for the slug.",
      ),

    description: z.string().trim().max(1000),

    providerId: z.string().trim().default(""),

    providerName: z
      .string()
      .trim()
      .max(150, "Provider name cannot exceed 150 characters.")
      .default(""),

    sortOrder: optionalIntegerSchema,

    productTypes: z
      .array(z.enum(["INVESTMENT_ORDER", "SAVINGS_ACCOUNT"]))
      .min(1, "Select at least one eligible product type."),

    premiumCalculation: z.enum(["FIXED", "PERCENTAGE", "PROVIDER_QUOTE"]),

    fixedPremium: optionalAmountSchema,

    premiumRate: optionalAmountSchema,

    minimumPremium: optionalAmountSchema,

    maximumPremium: optionalAmountSchema,

    currency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, "Enter a valid three-letter currency code."),

    minimumEligibleAmount: optionalAmountSchema,

    maximumEligibleAmount: optionalAmountSchema,

    coverageDuration: z.enum(["MATCH_PRODUCT_DURATION", "FIXED_DAYS"]),

    coverageDurationDays: optionalIntegerSchema,

    benefits: z.array(insurancePlanContentItemSchema).default([]),

    exclusions: z.array(insurancePlanContentItemSchema).default([]),

    termsVersion: z
      .string()
      .trim()
      .min(1, "Terms version is required.")
      .max(30, "Terms version cannot exceed 30 characters."),

    policyDocument: insurancePolicyDocumentSchema.nullable(),

    terms: z
      .array(insurancePlanContentItemSchema)
      .min(1, "Add at least one policy term.")
      .max(50, "You cannot add more than 50 policy terms."),
  })
  .superRefine((values, ctx) => {
    const addIssue = (path: keyof typeof values, message: string) => {
      ctx.addIssue({
        code: "custom",
        path: [path],
        message,
      });
    };

    const hasRegisteredProvider = values.providerId !== "";
    const hasManualProvider = values.providerName !== "";

    if (hasRegisteredProvider && hasManualProvider) {
      addIssue(
        "providerName",
        "Choose either a registered provider or a manual provider name, not both.",
      );
    }

    if (
      values.premiumCalculation === "FIXED" &&
      (values.fixedPremium === "" || Number(values.fixedPremium) <= 0)
    ) {
      addIssue("fixedPremium", "Fixed premium must be greater than zero.");
    }

    if (
      values.premiumCalculation === "PERCENTAGE" &&
      (values.premiumRate === "" || Number(values.premiumRate) <= 0)
    ) {
      addIssue("premiumRate", "Premium rate must be greater than zero.");
    }

    if (
      values.premiumCalculation === "PERCENTAGE" &&
      Number(values.premiumRate) > 100
    ) {
      addIssue("premiumRate", "Premium rate cannot exceed 100%.");
    }

    if (
      values.premiumCalculation === "PROVIDER_QUOTE" &&
      !hasRegisteredProvider &&
      !hasManualProvider
    ) {
      addIssue(
        "providerId",
        "Assign an insurance provider when using provider quotations.",
      );
    }

    if (
      values.minimumPremium !== "" &&
      values.maximumPremium !== "" &&
      Number(values.minimumPremium) > Number(values.maximumPremium)
    ) {
      addIssue(
        "maximumPremium",
        "Maximum premium must be greater than or equal to minimum premium.",
      );
    }

    if (
      values.minimumEligibleAmount !== "" &&
      values.maximumEligibleAmount !== "" &&
      Number(values.minimumEligibleAmount) >
        Number(values.maximumEligibleAmount)
    ) {
      addIssue(
        "maximumEligibleAmount",
        "Maximum eligible amount must be greater than or equal to minimum eligible amount.",
      );
    }

    if (
      values.coverageDuration === "FIXED_DAYS" &&
      (!values.coverageDurationDays || Number(values.coverageDurationDays) < 1)
    ) {
      addIssue(
        "coverageDurationDays",
        "Enter a coverage duration of at least one day.",
      );
    }
  });

export type InsurancePlanCreateInput = z.infer<
  typeof insurancePlanCreateSchema
>;

export type InsurancePlanContentItemInput = z.infer<
  typeof insurancePlanContentItemSchema
>;

export type InsurancePolicyDocumentInput = z.infer<
  typeof insurancePolicyDocumentSchema
>;
