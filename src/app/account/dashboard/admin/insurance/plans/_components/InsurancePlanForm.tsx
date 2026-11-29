"use client";

import { useActionState, useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  createInsurancePlanAction,
  type CreateInsurancePlanActionState,
} from "@/actions/admin/insurance/plan/createInsurancePlanAction";
import { deleteFileAction } from "@/actions/files/file";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { UploadButton } from "@/utils/uploadthing";
import { cn } from "@/lib/utils";

type InsuranceProviderOption = {
  id: string;
  name: string;
  legalName: string | null;
  country: string | null;
};

type InsurancePlanFormProps = {
  providers: InsuranceProviderOption[];
};

type InsurancePlanContentItem = {
  id: number;
  title: string;
  description: string;
};

type UploadedDocument = {
  key: string;
  url: string;
  name: string;
  type: "application/pdf";
  size: number;
};

const initialState: CreateInsurancePlanActionState = {
  status: "idle",
  message: "",
};

const PRODUCT_TYPES = [
  {
    value: "INVESTMENT_ORDER",
    label: "Investment orders",
    description: "Insurance coverage for eligible investment orders.",
  },
  {
    value: "SAVINGS_ACCOUNT",
    label: "Savings accounts",
    description: "Insurance coverage for eligible savings accounts.",
  },
] as const;

function generateSlug(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 140)
    .replace(/-+$/g, "");
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card className="border-border/70">
      <CardContent className="space-y-5 p-5 sm:p-6">
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          <p className="text-sm leading-6 text-muted-foreground">
            {description}
          </p>
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-2">
      <label className="text-sm font-medium">
        {label}
        {required && <span className="ml-1 text-destructive">*</span>}
      </label>
      {children}
      {hint && (
        <p className="text-xs leading-5 text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

function ContentItemEditor({
  label,
  description,
  emptyLabel,
  items,
  onChange,
}: {
  label: string;
  description: string;
  emptyLabel: string;
  items: InsurancePlanContentItem[];
  onChange: (items: InsurancePlanContentItem[]) => void;
}) {
  const [title, setTitle] = useState("");
  const [itemDescription, setItemDescription] = useState("");

  function addItem() {
    if (title.trim().length < 2) {
      toast.error("Enter a title with at least 2 characters.");
      return;
    }

    if (itemDescription.trim().length < 5) {
      toast.error("Enter a description with at least 5 characters.");
      return;
    }

    onChange([
      ...items,
      {
        id: Date.now(),
        title: title.trim(),
        description: itemDescription.trim(),
      },
    ]);

    setTitle("");
    setItemDescription("");
  }

  function removeItem(id: number) {
    onChange(items.filter((item) => item.id !== id));
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold">{label}</h3>
        <p className="text-xs leading-5 text-muted-foreground">{description}</p>
      </div>

      <div className="space-y-3 rounded-2xl border border-border/70 bg-muted/20 p-4">
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Item title"
          maxLength={120}
        />

        <Textarea
          value={itemDescription}
          onChange={(event) => setItemDescription(event.target.value)}
          placeholder="Describe this item..."
          rows={3}
          maxLength={2000}
          className="resize-y"
        />

        <Button
          type="button"
          variant="default"
          size="sm"
          onClick={addItem}
          className="w-full sm:w-auto"
        >
          <Plus className="mr-2 size-4" />
          Add {label.toLowerCase().replace(/s$/, "")}
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-center">
          <p className="text-sm text-muted-foreground">{emptyLabel}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, index) => (
            <div
              key={item.id}
              className="group rounded-xl border border-border/70 bg-muted/10 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
                    {index + 1}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="break-words text-sm font-semibold">
                      {item.title}
                    </p>
                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.title}`}
                  className="shrink-0 text-destructive"
                >
                  <X className="size-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function InsurancePlanForm({
  providers,
}: InsurancePlanFormProps) {
  const router = useRouter();

  const [state, formAction, isPending] = useActionState(
    createInsurancePlanAction,
    initialState,
  );

  const [planName, setPlanName] = useState("");
  const [premiumCalculation, setPremiumCalculation] = useState("FIXED");
  const [coverageDuration, setCoverageDuration] = useState(
    "MATCH_PRODUCT_DURATION",
  );

  const [benefits, setBenefits] = useState<InsurancePlanContentItem[]>([]);
  const [exclusions, setExclusions] = useState<InsurancePlanContentItem[]>([]);
  const [terms, setTerms] = useState<InsurancePlanContentItem[]>([]);

  const [document, setDocument] = useState<UploadedDocument | null>(null);
  const [isRemovingDocument, setIsRemovingDocument] = useState(false);

  const [providerMode, setProviderMode] = useState<"registered" | "manual">(
    "registered",
  );

  const slug = generateSlug(planName);

  useEffect(() => {
    if (state.status === "success" && state.planId) {
      toast.success(state.message || "Insurance plan created successfully.");
      router.push(`/account/dashboard/admin/insurance/plans/${state.planId}`);
      router.refresh();
    }

    if (state.status === "error" && state.message) {
      toast.error(state.message);
    }
  }, [state.status, state.planId, state.message, router]);

  async function removeDocument() {
    if (!document || isRemovingDocument) return;

    setIsRemovingDocument(true);

    try {
      const result = await deleteFileAction(document.key);

      if (result?.error) {
        toast.error(result.error);
        return;
      }

      setDocument(null);
      toast.success("Document removed.");
    } catch {
      toast.error("Unable to remove the document.");
    } finally {
      setIsRemovingDocument(false);
    }
  }

  return (
    <form action={formAction} className="space-y-6">
      <>
        <input
          type="hidden"
          name="benefits"
          value={JSON.stringify(
            benefits.map(({ title, description }) => ({ title, description })),
          )}
        />
        <input
          type="hidden"
          name="exclusions"
          value={JSON.stringify(
            exclusions.map(({ title, description }) => ({
              title,
              description,
            })),
          )}
        />
        <input
          type="hidden"
          name="terms"
          value={JSON.stringify(
            terms.map(({ title, description }) => ({ title, description })),
          )}
        />
        <input
          type="hidden"
          name="policyDocument"
          value={JSON.stringify(document ?? {})}
        />
      </>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Link
            href="/account/dashboard/admin/insurance/plans"
            className="mt-1 flex size-9 shrink-0 items-center hover:text-white justify-center rounded-xl border border-border transition hover:bg-muted"
            aria-label="Back to insurance plans"
          >
            <ArrowLeft className="size-4" />
          </Link>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-primary">
              <ShieldCheck className="size-3.5" />
              Insurance management
            </div>

            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Create insurance plan
            </h1>

            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              Configure an insurance product, its eligibility rules, premium
              calculation and coverage terms.
            </p>
          </div>
        </div>

        <span className="inline-flex w-fit items-center rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
          New plans are saved as drafts
        </span>
      </div>

      <FormSection
        title="Basic information"
        description="Define the identity and general details of this insurance plan."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Plan name" required>
            <Input
              name="name"
              value={planName}
              onChange={(event) => setPlanName(event.target.value)}
              placeholder="Enter insurance plan name"
              required
              maxLength={120}
            />
          </Field>

          <Field
            label="Plan slug"
            hint="Automatically generated from the plan name."
            required
          >
            <Input
              name="slug"
              value={slug}
              readOnly
              placeholder="Slug name"
              required
              maxLength={140}
              className="bg-muted/50 font-mono text-sm"
            />
          </Field>

          <div className="md:col-span-2">
            <Field label="Description">
              <Textarea
                name="description"
                placeholder="Describe what this insurance plan provides..."
                rows={3}
                maxLength={1000}
              />
            </Field>
          </div>
          <Field
            label="Provider assignment"
            hint="Choose how the insurance provider will be assigned to this plan."
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setProviderMode("registered")}
                className={cn(
                  "rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
                  providerMode === "registered"
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted",
                )}
              >
                Registered provider
              </button>

              <button
                type="button"
                onClick={() => setProviderMode("manual")}
                className={cn(
                  "rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
                  providerMode === "manual"
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted",
                )}
              >
                Manual entry
              </button>
            </div>
          </Field>

          {providerMode === "registered" ? (
            <Field
              label="Insurance provider"
              hint="Select an existing provider registered on the platform."
            >
              <select
                name="providerId"
                defaultValue=""
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">No provider assigned</option>
                {providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.name}
                    {provider.country ? ` (${provider.country})` : ""}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <Field
              label="Insurance provider name"
              hint="Enter the insurance company name manually."
            >
              <Input
                name="providerName"
                placeholder="e.g. Allianz, AXA, Leadway Assurance"
                maxLength={150}
              />
            </Field>
          )}

          <Field
            label="Display order"
            hint="Lower numbers appear before higher numbers."
          >
            <Input
              name="sortOrder"
              type="number"
              min={0}
              step={1}
              defaultValue={0}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection
        title="Product eligibility"
        description="Choose which products can be covered by this insurance plan."
      >
        <div className="grid gap-3 md:grid-cols-2">
          {PRODUCT_TYPES.map((product) => (
            <label
              key={product.value}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-border/70 p-4 transition hover:border-primary/40"
            >
              <input
                type="checkbox"
                name="productTypes"
                value={product.value}
                className="mt-1 size-4 accent-primary"
              />

              <span className="space-y-1">
                <span className="block text-sm font-medium">
                  {product.label}
                </span>
                <span className="block text-xs leading-5 text-muted-foreground">
                  {product.description}
                </span>
              </span>
            </label>
          ))}
        </div>
      </FormSection>

      <FormSection
        title="Premium configuration"
        description="Determine how the insurance premium will be calculated."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Premium calculation" required>
            <select
              name="premiumCalculation"
              value={premiumCalculation}
              onChange={(event) => setPremiumCalculation(event.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="FIXED">Fixed premium</option>
              <option value="PERCENTAGE">Percentage of eligible amount</option>
              <option value="PROVIDER_QUOTE">Provider quotation</option>
            </select>
          </Field>

          <Field label="Currency" required>
            <Input
              name="currency"
              defaultValue="USD"
              placeholder="USD"
              maxLength={3}
              required
            />
          </Field>

          {premiumCalculation === "FIXED" && (
            <Field label="Fixed premium" required>
              <Input
                name="fixedPremium"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="e.g. 25.00"
                required
              />
            </Field>
          )}

          {premiumCalculation === "PERCENTAGE" && (
            <Field
              label="Premium rate (%)"
              required
              hint="The percentage applied to the eligible investment or savings amount."
            >
              <Input
                name="premiumRate"
                type="number"
                min="0.01"
                max="100"
                step="0.01"
                placeholder="e.g. 2.5"
                required
              />
            </Field>
          )}

          {premiumCalculation === "PROVIDER_QUOTE" && (
            <div className="md:col-span-2 rounded-xl border border-sky-500/20 bg-sky-500/5 p-4">
              <p className="text-sm font-medium">Provider quotation required</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                The premium will be determined through a provider quotation. The
                quotation and payment workflow must be implemented before this
                plan can be offered.
              </p>
            </div>
          )}

          <Field label="Minimum premium">
            <Input
              name="minimumPremium"
              type="number"
              min="0"
              step="0.01"
              placeholder="Optional"
            />
          </Field>

          <Field label="Maximum premium">
            <Input
              name="maximumPremium"
              type="number"
              min="0"
              step="0.01"
              placeholder="Optional"
            />
          </Field>
        </div>
      </FormSection>

      <FormSection
        title="Coverage eligibility"
        description="Set the minimum and maximum underlying amount eligible for insurance."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Minimum eligible amount">
            <Input
              name="minimumEligibleAmount"
              type="number"
              min="0"
              step="0.01"
              placeholder="Optional"
            />
          </Field>

          <Field label="Maximum eligible amount">
            <Input
              name="maximumEligibleAmount"
              type="number"
              min="0"
              step="0.01"
              placeholder="Optional"
            />
          </Field>
        </div>
      </FormSection>

      <FormSection
        title="Coverage duration"
        description="Determine how long the insurance policy remains in force."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Coverage duration" required>
            <select
              name="coverageDuration"
              value={coverageDuration}
              onChange={(event) => setCoverageDuration(event.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="MATCH_PRODUCT_DURATION">
                Match product duration
              </option>
              <option value="FIXED_DAYS">Fixed number of days</option>
            </select>
          </Field>

          {coverageDuration === "FIXED_DAYS" && (
            <Field label="Coverage duration in days" required>
              <Input
                name="coverageDurationDays"
                type="number"
                min={1}
                step={1}
                placeholder="e.g. 365"
                required
              />
            </Field>
          )}
        </div>

        <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-4">
          <p className="text-sm font-medium">Coverage duration behaviour</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {coverageDuration === "MATCH_PRODUCT_DURATION"
              ? "The policy duration will follow the underlying investment order or savings product duration."
              : "The policy will use the fixed number of days configured above."}
          </p>
        </div>
      </FormSection>

      <FormSection
        title="Benefits and exclusions"
        description="Define what the insurance plan covers and what is excluded."
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <ContentItemEditor
            label="Benefits"
            description="Add the protections and benefits offered by this plan."
            emptyLabel="No benefits added yet."
            items={benefits}
            onChange={setBenefits}
          />

          <ContentItemEditor
            label="Exclusions"
            description="Define circumstances, events or conditions that are not covered."
            emptyLabel="No exclusions added yet."
            items={exclusions}
            onChange={setExclusions}
          />
        </div>
      </FormSection>

      <FormSection
        title="Terms and conditions"
        description="Configure the terms customers must accept before purchasing this insurance plan."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field
            label="Terms version"
            required
            hint="Increment this whenever the terms are materially revised."
          >
            <Input
              name="termsVersion"
              placeholder="e.g. 1.0"
              defaultValue="1.0"
              required
              maxLength={30}
            />
          </Field>
        </div>

        <ContentItemEditor
          label="Policy terms"
          description="Add the individual conditions customers must agree to. At least one term is required."
          emptyLabel="No terms added yet. Add the first policy term below."
          items={terms}
          onChange={setTerms}
        />

        {terms.length === 0 && (
          <p className="text-xs font-medium text-destructive">
            At least one policy term is required.
          </p>
        )}

        <div className="space-y-4 rounded-2xl border border-border/70 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileText className="size-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold">
                Official Policy Document
              </h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Upload an optional document containing the complete policy
                wording or supporting terms.
              </p>
            </div>
          </div>

          {!document ? (
            <div className="rounded-xl border border-dashed border-border p-5">
              <div className="flex flex-col items-center text-center">
                <UploadCloud className="size-8 text-muted-foreground" />
                <p className="mt-3 text-sm font-medium">
                  Upload Official Policy Document
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Select the official policy document to attach it to this plan.
                </p>

                <div className="mt-4">
                  <UploadButton
                    endpoint="insurancePolicyDocument"
                    onClientUploadComplete={(res) => {
                      const file = res?.[0];

                      if (!file) {
                        toast.error("Upload failed.");
                        return;
                      }

                      if (file.type !== "application/pdf") {
                        toast.error("Only PDF policy documents are allowed.");
                        return;
                      }

                      const uploadedDocument: UploadedDocument = {
                        key: file.key,
                        url: file.url,
                        name: file.name,
                        type: "application/pdf",
                        size: file.size,
                      };

                      setDocument(uploadedDocument);

                      toast.success("Official Policy Document attached.");
                    }}
                    onUploadError={(error) => {
                      toast.error(error.message || "Document upload failed.");
                    }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 overflow-hidden rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04]">
              <div className="flex flex-col gap-3 border-b border-border/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
                    <FileText className="size-5" />
                  </div>

                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold">
                      {document.name}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Document attached
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void removeDocument()}
                  disabled={isRemovingDocument || isPending}
                  className="shrink-0 text-destructive"
                >
                  {isRemovingDocument ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <Trash2 className="mr-2 size-4" />
                  )}
                  Remove document
                </Button>
              </div>

              {document.type === "application/pdf" ? (
                <div className="px-4 pb-4">
                  <div className="overflow-hidden rounded-xl border border-border/70 bg-muted/10">
                    <iframe
                      src={document.url}
                      title="Policy document preview"
                      className="h-[450px] w-full sm:h-[550px]"
                    />
                  </div>
                </div>
              ) : (
                <div className="px-4 pb-4">
                  <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-muted/10 p-3">
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                    <p className="break-words text-sm">
                      {document.name} is attached and ready to be saved with
                      this plan.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </FormSection>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          asChild
          variant="secondary"
          disabled={isPending}
          className="w-full sm:w-auto"
        >
          <Link href="/account/dashboard/admin/insurance/plans">Cancel</Link>
        </Button>

        <Button
          type="submit"
          disabled={isPending || terms.length === 0 || isRemovingDocument}
          className="w-full sm:w-auto"
        >
          {isPending ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Creating plan...
            </>
          ) : (
            <>
              <Plus className="mr-2 size-4" />
              Create draft plan
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
