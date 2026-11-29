"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Power, PowerOff } from "lucide-react";

import { InsurancePlanStatus } from "@/generated/prisma";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { updateInsurancePlanStatusAction } from "@/actions/admin/insurance/plan/updateInsurancePlanStatusAction";

type InsurancePlanStatusActionsProps = {
  planId: string;
  status: InsurancePlanStatus;
};

type StatusUpdateFormProps = {
  planId: string;
  status: InsurancePlanStatus;
  label: string;
  icon: React.ReactNode;
  destructive?: boolean;
};

const initialState = {
  status: "idle" as const,
  message: "",
};

function StatusUpdateForm({
  planId,
  status,
  label,
  icon,
  destructive = false,
}: StatusUpdateFormProps) {
  const router = useRouter();
  const formId = useId();

  const [state, formAction, isPending] = useActionState(
    updateInsurancePlanStatusAction,
    initialState,
  );

  const [dialogOpen, setDialogOpen] = useState(false);

  const isArchiveAction = status === InsurancePlanStatus.ARCHIVED;

  useEffect(() => {
    if (state.status === "success") {
      setDialogOpen(false);
      router.refresh();
    }
  }, [state.status, router]);

  return (
    <form id={formId} action={formAction} className="space-y-1">
      <input type="hidden" name="planId" value={planId} />
      <input type="hidden" name="status" value={status} />

      {isArchiveAction ? (
        <AlertDialog
          open={dialogOpen}
          onOpenChange={(open) => {
            if (!isPending) {
              setDialogOpen(open);
            }
          }}
        >
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              size="sm"
              variant={destructive ? "destructive" : "ghost"}
              disabled={isPending}
              className="w-full justify-start gap-2"
            >
              {icon}
              {label}
            </Button>
          </AlertDialogTrigger>

          <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle>Archive this insurance plan?</AlertDialogTitle>

              <AlertDialogDescription>
                This plan will be permanently archived and cannot be
                reactivated. Existing policies and associated records will
                remain preserved.
              </AlertDialogDescription>
            </AlertDialogHeader>

            {state.status === "error" && (
              <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
                {state.message}
              </div>
            )}

            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>

              <Button
                type="submit"
                form={formId}
                variant="destructive"
                disabled={isPending}
              >
                {isPending ? "Archiving..." : "Archive plan"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : (
        <Button
          type="submit"
          size="sm"
          variant={destructive ? "destructive" : "ghost"}
          disabled={isPending}
          className="w-full justify-start gap-2"
        >
          {icon}
          {isPending ? "Updating..." : label}
        </Button>
      )}

      {!isArchiveAction && state.status === "error" && (
        <p className="max-w-[220px] text-xs text-destructive">
          {state.message}
        </p>
      )}

      {!isArchiveAction && state.status === "success" && (
        <p className="max-w-[220px] text-xs text-emerald-600">
          {state.message}
        </p>
      )}
    </form>
  );
}

export function InsurancePlanStatusActions({
  planId,
  status,
}: InsurancePlanStatusActionsProps) {
  if (status === InsurancePlanStatus.ARCHIVED) {
    return (
      <span className="text-xs text-muted-foreground">
        No actions available
      </span>
    );
  }

  return (
    <div className="flex min-w-[140px] flex-col gap-2">
      {status === InsurancePlanStatus.DRAFT && (
        <>
          <StatusUpdateForm
            planId={planId}
            status={InsurancePlanStatus.ACTIVE}
            label="Activate"
            icon={<Power className="size-3.5" />}
          />

          <StatusUpdateForm
            planId={planId}
            status={InsurancePlanStatus.ARCHIVED}
            label="Archive"
            icon={<Archive className="size-3.5" />}
            destructive
          />
        </>
      )}

      {status === InsurancePlanStatus.ACTIVE && (
        <StatusUpdateForm
          planId={planId}
          status={InsurancePlanStatus.INACTIVE}
          label="Deactivate"
          icon={<PowerOff className="size-3.5" />}
        />
      )}

      {status === InsurancePlanStatus.INACTIVE && (
        <>
          <StatusUpdateForm
            planId={planId}
            status={InsurancePlanStatus.ACTIVE}
            label="Activate"
            icon={<Power className="size-3.5" />}
          />

          <StatusUpdateForm
            planId={planId}
            status={InsurancePlanStatus.ARCHIVED}
            label="Archive"
            icon={<Archive className="size-3.5" />}
            destructive
          />
        </>
      )}
    </div>
  );
}
