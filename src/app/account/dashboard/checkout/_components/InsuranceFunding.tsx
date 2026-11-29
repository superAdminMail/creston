import type { InsuranceCheckoutDetails } from "../_lib/getInsuranceCheckoutDetails";
import type { CheckoutFundingMethodType } from "@/lib/types/payments/checkout.types";
import InsuranceFundingClient from "./InsuranceFundingClient";

type InsuranceFundingProps = {
  details: InsuranceCheckoutDetails;
  fundingMethodType: CheckoutFundingMethodType | null;
};

export default function InsuranceFunding({
  details,
  fundingMethodType,
}: InsuranceFundingProps) {
  return (
    <InsuranceFundingClient
      details={details}
      fundingMethodType={fundingMethodType ?? "BANK_TRANSFER"}
    />
  );
}
