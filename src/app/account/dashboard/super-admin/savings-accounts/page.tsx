import { getSuperAdminSavingsAccounts } from "@/actions/super-admin/savings-accounts/getSuperAdminSavingsAccounts";

import { SavingsAccountsHeader } from "./_components/SavingsAccountsHeader";
import { SavingsAccountsTable } from "./_components/SavingsAccountsTable";

export default async function SuperAdminSavingsAccountsPage() {
  const data = await getSuperAdminSavingsAccounts();

  return (
    <div className="space-y-6">
      <SavingsAccountsHeader />

      <section className="grid gap-4 md:grid-cols-4">
        <div className="card-premium rounded-[1.75rem] p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-slate-500">
            Total accounts
          </p>
          <p className="mt-3 text-3xl font-semibold text-white">
            {data.totalAccountsCount}
          </p>
        </div>
        <div className="card-premium rounded-[1.75rem] p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-slate-500">
            Active accounts
          </p>
          <p className="mt-3 text-3xl font-semibold text-white">
            {data.activeAccountsCount}
          </p>
        </div>
        <div className="card-premium rounded-[1.75rem] p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-slate-500">
            Locked accounts
          </p>
          <p className="mt-3 text-3xl font-semibold text-white">
            {data.lockedAccountsCount}
          </p>
        </div>
        <div className="card-premium rounded-[1.75rem] p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-slate-500">
            Total balance
          </p>
          <p className="mt-3 text-3xl font-semibold text-white">
            {data.totalBalance.toLocaleString("en-US", {
              style: "currency",
              currency: "USD",
            })}
          </p>
        </div>
      </section>

      <SavingsAccountsTable data={data} />
    </div>
  );
}
