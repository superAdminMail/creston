"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import {
  changeUserRoleAction,
  type ChangeUserRoleState,
} from "@/actions/super-admin/users/changeUserRoleAction";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UserRole } from "@/generated/prisma";
import type { DashboardDirectoryUser } from "@/lib/types/dashboard";

type ChangeUserRoleDialogProps = {
  target: DashboardDirectoryUser | null;
  onOpenChange: (open: boolean) => void;
  onUserUpdated: (user: DashboardDirectoryUser) => void;
};

const initialState = {
  status: "idle",
} satisfies ChangeUserRoleState;

const roleOptions = [
  {
    value: UserRole.USER,
    label: "User",
    description: "Standard platform access",
  },
  {
    value: UserRole.MODERATOR,
    label: "Moderator",
    description: "Moderation and community oversight",
  },
  {
    value: UserRole.ADMIN,
    label: "Admin",
    description: "Administrative platform access",
  },
];

const roleLabels: Record<UserRole, string> = {
  [UserRole.USER]: "User",
  [UserRole.MODERATOR]: "Moderator",
  [UserRole.ADMIN]: "Admin",
  [UserRole.SUPER_ADMIN]: "Super Admin",
};

export function ChangeUserRoleDialog({
  target,
  onOpenChange,
  onUserUpdated,
}: ChangeUserRoleDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.USER);
  const [requestError, setRequestError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedRole(target?.role ?? UserRole.USER);
    setRequestError(null);
  }, [target?.id, target?.role]);

  function handleOpenChange(open: boolean) {
    if (!open && isPending) return;

    if (open) {
      setRequestError(null);
    }

    onOpenChange(open);
  }

  function handleSubmit() {
    if (!target || isPending || selectedRole === target.role) return;

    const currentTarget = target;
    const requestedRole = selectedRole;

    setRequestError(null);

    startTransition(async () => {
      try {
        const formData = new FormData();

        formData.set("userId", currentTarget.id);
        formData.set("role", requestedRole);

        const result = await changeUserRoleAction(initialState, formData);

        if (result.status === "error") {
          const message =
            result.message ?? "Unable to change this user's role.";

          setRequestError(message);
          toast.error(message);
          return;
        }

        onUserUpdated({
          ...currentTarget,
          role: requestedRole,
        });

        toast.success(result.message ?? "User role updated successfully.");

        onOpenChange(false);
        router.refresh();
      } catch {
        const message = "Unable to change this user's role. Please try again.";

        setRequestError(message);
        toast.error(message);
      }
    });
  }

  return (
    <Dialog open={Boolean(target)} onOpenChange={handleOpenChange}>
      <DialogContent className="!max-h-[92dvh] !overflow-hidden !rounded-[1.75rem] !border-slate-200 !bg-white !bg-none !p-0 !text-slate-950 !shadow-[0_24px_70px_rgba(15,23,42,0.18)] dark:!border-white/10 dark:!bg-zinc-950 dark:!text-white">
        {target ? (
          <div className="flex max-h-[92dvh] min-h-0 flex-col">
            <DialogHeader className="shrink-0 space-y-3 border-b border-slate-200/80 px-5 py-5 pr-12 dark:border-white/10 sm:px-6">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-blue-200/70 bg-blue-50 text-blue-700 shadow-sm dark:border-blue-400/20 dark:bg-blue-400/10 dark:text-blue-300">
                <ShieldCheck className="h-5 w-5" />
              </div>

              <DialogTitle className="text-2xl font-semibold tracking-[-0.04em] text-slate-950 dark:text-white">
                Change user role
              </DialogTitle>

              <DialogDescription className="text-sm leading-6 text-slate-600 dark:text-slate-400">
                Update the administrative access level assigned to{" "}
                {target.fullName}. The new role will determine which areas of
                the platform this user can access.
              </DialogDescription>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-y-contain px-5 py-5 [scrollbar-gutter:stable] sm:px-6">
              <div className="space-y-4 rounded-[1.35rem] border border-slate-200/80 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <div className="space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    User
                  </p>
                  <p className="font-semibold text-slate-950 dark:text-white">
                    {target.fullName}
                  </p>
                  <p className="break-all text-sm text-slate-600 dark:text-slate-400">
                    {target.email}
                  </p>
                </div>

                <div className="grid gap-3 border-t border-slate-200/80 pt-3 dark:border-white/10 sm:grid-cols-2">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Current role
                    </p>
                    <p className="text-sm font-semibold text-slate-950 dark:text-white">
                      {roleLabels[target.role]}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Account status
                    </p>
                    <p className="text-sm font-semibold text-slate-950 dark:text-white">
                      {target.accountStatus}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="change-user-role"
                  className="text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Assign new role
                </label>

                <Select
                  value={selectedRole}
                  onValueChange={(value) => {
                    setSelectedRole(value as UserRole);
                    setRequestError(null);
                  }}
                  disabled={isPending}
                >
                  <SelectTrigger
                    id="change-user-role"
                    className="h-12 rounded-xl border-slate-200 bg-white text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                  >
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>

                  <SelectContent>
                    {roleOptions.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium">{role.label}</span>
                          <span className="text-xs text-muted-foreground">
                            {role.description}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                  Super Admin privileges cannot be assigned through this
                  standard role-change process.
                </p>
              </div>

              {selectedRole !== target.role ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-sm leading-5 text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
                  This will change the user's role from{" "}
                  <strong>{roleLabels[target.role]}</strong> to{" "}
                  <strong>{roleLabels[selectedRole]}</strong>.
                </div>
              ) : null}

              {requestError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-300"
                >
                  {requestError}
                </div>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-col gap-3 border-t border-slate-200/80 bg-white px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] dark:border-white/10 dark:bg-zinc-950 sm:flex-row sm:justify-end sm:px-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isPending}
                className="w-full rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-950 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:bg-white/[0.08] sm:w-auto"
              >
                Cancel
              </Button>

              <Button
                type="button"
                onClick={handleSubmit}
                disabled={isPending || selectedRole === target.role}
                className="w-full rounded-full bg-slate-950 text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 sm:w-auto"
              >
                {isPending ? "Updating role..." : "Confirm"}
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
