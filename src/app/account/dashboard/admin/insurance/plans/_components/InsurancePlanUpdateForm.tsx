"use client";

import { useActionState, useEffect, useState } from "react";
import { ArrowLeft, FileText, Plus, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";

import { createFileAssetFromUpload } from "@/actions/files/createFileAssetFromUpload";
import { UploadButton } from "@/utils/uploadthing";
import {
  updateInsurancePlanAction,
  UpdateInsurancePlanActionState,
} from "@/actions/admin/insurance/plan/updateInsurancePlanAction";

type InsurancePlanContentItem = {
  title: string;
  description: string;
};

type InsurancePlanUpdateFormProps = {
  plan: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    providerId: string | null;
    providerName: string | null;
    sortOrder: number;
    productTypes: string[];
    premiumCalculation: string;
    fixedPremium: string | number | null;
    premiumRate: string | number | null;
    minimumPremium: string | number | null;
    maximumPremium: string | number | null;
    currency: string;
    minimumEligibleAmount: string | number | null;
    maximumEligibleAmount: string | number | null;
    coverageDuration: string;
    coverageDurationDays: number | null;
    benefits: InsurancePlanContentItem[];
    exclusions: InsurancePlanContentItem[];
    terms: InsurancePlanContentItem[];
    termsVersion: string;
    termsFileAssetId: string | null;
    termsFileUrl: string | null;
  };
  providers: {
    id: string;
    name: string;
  }[];
};

const initialState: UpdateInsurancePlanActionState = {
  status: "idle",
};

function stringValue(value: string | number | null | undefined) {
  return value === null || value === undefined ? "" : String(value);
}

function createEmptyItem(): InsurancePlanContentItem {
  return {
    title: "",
    description: "",
  };
}

function normalizeItems(
  items: InsurancePlanContentItem[] | undefined,
): InsurancePlanContentItem[] {
  if (!items || items.length === 0) {
    return [];
  }

  return items.map((item) => ({
    title: item.title ?? "",
    description: item.description ?? "",
  }));
}

function ContentEditor({
  title,
  description,
  items,
  onChange,
  emptyLabel,
}: {
  title: string;
  description: string;
  items: InsurancePlanContentItem[];
  onChange: (items: InsurancePlanContentItem[]) => void;
  emptyLabel: string;
}) {
  function updateItem(
    index: number,
    field: keyof InsurancePlanContentItem,
    value: string,
  ) {
    onChange(
      items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  function removeItem(index: number) {
    onChange(items.filter((_, itemIndex) => itemIndex !== index));
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-500">{description}</p>
        </div>

        <button
          type="button"
          onClick={() => onChange([...items, createEmptyItem()])}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          <Plus className="size-4" />
          Add item
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 px-4 py-8 text-center">
          <p className="text-sm text-gray-500">{emptyLabel}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item, index) => (
            <div
              key={index}
              className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 sm:p-5"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-gray-700">
                  Item {index + 1}
                </span>

                <button
                  type="button"
                  onClick={() => removeItem(index)}
                  className="inline-flex items-center gap-1.5 rounded-md p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
                  aria-label={`Remove item ${index + 1}`}
                >
                  <Trash2 className="size-4" />
                  <span className="hidden text-xs sm:inline">Remove</span>
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Title
                  </label>
                  <input
                    value={item.title}
                    onChange={(event) =>
                      updateItem(index, "title", event.target.value)
                    }
                    placeholder="Enter item title"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Description
                  </label>
                  <textarea
                    value={item.description}
                    onChange={(event) =>
                      updateItem(index, "description", event.target.value)
                    }
                    rows={3}
                    placeholder="Describe this item"
                    className="w-full resize-y rounded-lg border border-gray-200 bg-white px-3 py-3 text-sm outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function InsurancePlanUpdateForm({
  plan,
  providers,
}: InsurancePlanUpdateFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateInsurancePlanAction,
    initialState,
  );

  const [benefits, setBenefits] = useState(normalizeItems(plan.benefits));
  const [exclusions, setExclusions] = useState(normalizeItems(plan.exclusions));
  const [terms, setTerms] = useState(normalizeItems(plan.terms));

  const [termsFileAssetId, setTermsFileAssetId] = useState(
    plan.termsFileAssetId ?? "",
  );
  const [termsFileUrl, setTermsFileUrl] = useState(plan.termsFileUrl ?? "");
  const [isUploading, setIsUploading] = useState(false);

  const [providerMode, setProviderMode] = useState<
    "registered" | "manual" | "none"
  >(plan.providerId ? "registered" : plan.providerName ? "manual" : "none");

  const [providerId, setProviderId] = useState(plan.providerId ?? "");
  const [providerName, setProviderName] = useState(plan.providerName ?? "");

  useEffect(() => {
    if (state.status === "success") {
      toast.success(state.message ?? "Insurance plan updated.");
    }

    if (state.status === "error") {
      toast.error(state.message ?? "Unable to update insurance plan.");
    }
  }, [state]);

  async function removeTermsDocument() {
    setTermsFileAssetId("");
    setTermsFileUrl("");
  }

  return (
    <form action={formAction} className="space-y-8">
      <>
        <input type="hidden" name="planId" value={plan.id} />
        <input type="hidden" name="benefits" value={JSON.stringify(benefits)} />
        <input
          type="hidden"
          name="exclusions"
          value={JSON.stringify(exclusions)}
        />
        <input type="hidden" name="terms" value={JSON.stringify(terms)} />
        <input type="hidden" name="termsFileAssetId" value={termsFileAssetId} />
        {providerMode === "none" && (
          <>
            <input type="hidden" name="providerId" value="" />
            <input type="hidden" name="providerName" value="" />
          </>
        )}
      </>

      <div className="space-y-8">
        <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
          <div className="mb-6 space-y-1">
            <h2 className="text-lg font-semibold text-gray-900">
              Plan information
            </h2>
            <p className="text-sm text-gray-500">
              Update the plan identity and provider details.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Plan name
              </label>
              <input
                name="name"
                required
                defaultValue={plan.name}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Slug</label>
              <input
                name="slug"
                required
                defaultValue={plan.slug}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                name="description"
                defaultValue={plan.description ?? ""}
                rows={4}
                className="w-full resize-y rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
            </div>

            <div className="space-y-3 md:col-span-2">
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">
                  Insurance provider
                </label>
                <p className="text-xs text-gray-500">
                  Assign an existing provider or enter a provider manually.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { value: "registered", label: "Registered provider" },
                  { value: "manual", label: "Manual provider" },
                  { value: "none", label: "No provider" },
                ].map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    onClick={() => {
                      setProviderMode(
                        mode.value as "registered" | "manual" | "none",
                      );
                      setProviderId("");
                      setProviderName("");
                    }}
                    className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                      providerMode === mode.value
                        ? "border-gray-900 bg-gray-900 text-white"
                        : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {providerMode === "registered" && (
                <div className="space-y-2">
                  <select
                    name="providerId"
                    value={providerId}
                    onChange={(event) => setProviderId(event.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
                  >
                    <option value="">Select a provider</option>
                    {providers.map((provider) => (
                      <option key={provider.id} value={provider.id}>
                        {provider.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {providerMode === "manual" && (
                <div className="space-y-2">
                  <input
                    name="providerName"
                    value={providerName}
                    onChange={(event) => setProviderName(event.target.value)}
                    maxLength={150}
                    placeholder="Enter insurance provider name"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
                  />
                </div>
              )}

              {providerMode === "none" && (
                <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-3">
                  <p className="text-sm text-gray-500">
                    This plan will not be assigned to an insurance provider.
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Sort order
              </label>
              <input
                name="sortOrder"
                type="number"
                defaultValue={plan.sortOrder}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
          <div className="mb-6 space-y-1">
            <h2 className="text-lg font-semibold text-gray-900">
              Product eligibility
            </h2>
            <p className="text-sm text-gray-500">
              Select the products this plan can be applied to.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { value: "INVESTMENT_ORDER", label: "Investment orders" },
              { value: "SAVINGS_ACCOUNT", label: "Savings accounts" },
            ].map((type) => (
              <label
                key={type.value}
                className="flex items-center gap-3 rounded-xl border border-gray-200 p-4 transition hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  name="productTypes"
                  value={type.value}
                  defaultChecked={plan.productTypes.includes(type.value)}
                  className="size-4 rounded border-gray-300"
                />
                <span className="text-sm font-medium text-gray-700">
                  {type.label}
                </span>
              </label>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Minimum eligible amount
              </label>
              <input
                name="minimumEligibleAmount"
                type="number"
                step="any"
                defaultValue={stringValue(plan.minimumEligibleAmount)}
                placeholder="Optional"
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Maximum eligible amount
              </label>
              <input
                name="maximumEligibleAmount"
                type="number"
                step="any"
                defaultValue={stringValue(plan.maximumEligibleAmount)}
                placeholder="Optional"
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
          <div className="mb-6 space-y-1">
            <h2 className="text-lg font-semibold text-gray-900">
              Premium configuration
            </h2>
            <p className="text-sm text-gray-500">
              Configure how the insurance premium is calculated.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Calculation method
              </label>
              <select
                name="premiumCalculation"
                defaultValue={plan.premiumCalculation}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              >
                <option value="FIXED">Fixed premium</option>
                <option value="PERCENTAGE">Percentage</option>
                <option value="PROVIDER_QUOTE">Provider quote</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Currency
              </label>
              <input
                name="currency"
                required
                defaultValue={plan.currency}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Fixed premium
              </label>
              <input
                name="fixedPremium"
                type="number"
                step="any"
                defaultValue={stringValue(plan.fixedPremium)}
                placeholder="Applicable for fixed premium"
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Premium rate (%)
              </label>
              <input
                name="premiumRate"
                type="number"
                step="any"
                defaultValue={stringValue(plan.premiumRate)}
                placeholder="Applicable for percentage"
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Minimum premium
              </label>
              <input
                name="minimumPremium"
                type="number"
                step="any"
                defaultValue={stringValue(plan.minimumPremium)}
                placeholder="Optional"
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Maximum premium
              </label>
              <input
                name="maximumPremium"
                type="number"
                step="any"
                defaultValue={stringValue(plan.maximumPremium)}
                placeholder="Optional"
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
          <div className="mb-6 space-y-1">
            <h2 className="text-lg font-semibold text-gray-900">
              Coverage duration
            </h2>
            <p className="text-sm text-gray-500">
              Define how the policy duration is determined.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Duration type
              </label>
              <select
                name="coverageDuration"
                defaultValue={plan.coverageDuration}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              >
                <option value="MATCH_PRODUCT_DURATION">
                  Match product duration
                </option>
                <option value="FIXED_DAYS">Fixed days</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Coverage days
              </label>
              <input
                name="coverageDurationDays"
                type="number"
                min="1"
                defaultValue={stringValue(plan.coverageDurationDays)}
                placeholder="Applicable for fixed duration"
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
          <ContentEditor
            title="Benefits"
            description="Describe the coverage and benefits offered by this plan."
            items={benefits}
            onChange={setBenefits}
            emptyLabel="No benefits have been added yet."
          />
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
          <ContentEditor
            title="Exclusions"
            description="Specify what is excluded from this insurance coverage."
            items={exclusions}
            onChange={setExclusions}
            emptyLabel="No exclusions have been added yet."
          />
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
          <ContentEditor
            title="Policy terms"
            description="Manage the policy terms and conditions."
            items={terms}
            onChange={setTerms}
            emptyLabel="Add at least one policy term."
          />

          <div className="mt-6 space-y-2">
            <label className="text-sm font-medium text-gray-700">
              Terms version
            </label>
            <input
              name="termsVersion"
              required
              defaultValue={plan.termsVersion}
              placeholder="e.g. 1.0"
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
            />
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
          <div className="mb-6 space-y-1">
            <h2 className="text-lg font-semibold text-gray-900">
              Terms document
            </h2>
            <p className="text-sm text-gray-500">
              Attach an optional PDF containing the full policy terms.
            </p>
          </div>

          {termsFileUrl ? (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-white text-gray-600">
                    <FileText className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      Policy terms document
                    </p>
                    <p className="text-xs text-gray-500">
                      Existing document attached
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={removeTermsDocument}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                >
                  <X className="size-4" />
                  Remove document
                </button>
              </div>

              <div className="overflow-hidden rounded-xl border border-gray-200">
                <iframe
                  src={termsFileUrl}
                  title="Policy terms PDF preview"
                  className="h-[500px] w-full"
                />
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center sm:p-8">
              <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-gray-100 text-gray-600">
                <Upload className="size-5" />
              </div>

              <p className="text-sm font-medium text-gray-900">
                Upload policy terms
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Upload a PDF document
              </p>

              <div className="mt-5 flex justify-center">
                <UploadButton
                  endpoint="photoManager"
                  onUploadBegin={() => setIsUploading(true)}
                  onClientUploadComplete={async (res) => {
                    setIsUploading(false);

                    const file = res?.[0];

                    if (!file) {
                      toast.error("Upload failed.");
                      return;
                    }

                    try {
                      const asset = await createFileAssetFromUpload({
                        url: file.url,
                        key: file.key,
                        name: file.name,
                        size: file.size,
                        type: file.type,
                      });

                      if (!asset?.id) {
                        toast.error(
                          "Unable to register the uploaded document.",
                        );
                        return;
                      }

                      setTermsFileAssetId(asset.id);
                      setTermsFileUrl(file.url);
                      toast.success("Document uploaded successfully.");
                    } catch {
                      toast.error("Unable to register the uploaded document.");
                    }
                  }}
                  onUploadError={() => {
                    setIsUploading(false);
                    toast.error("Document upload failed.");
                  }}
                />
              </div>
            </div>
          )}

          {isUploading && (
            <p className="mt-3 text-center text-sm text-gray-500">
              Uploading document...
            </p>
          )}
        </section>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          <ArrowLeft className="size-4" />
          Cancel
        </button>

        <button
          type="submit"
          disabled={isPending || isUploading}
          className="inline-flex items-center justify-center rounded-lg bg-gray-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Saving changes..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
