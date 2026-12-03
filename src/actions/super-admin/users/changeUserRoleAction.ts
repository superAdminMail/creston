"use server";

import { revalidatePath } from "next/cache";

import { UserAccountStatus, UserRole } from "@/generated/prisma";
import {
  createErrorFormState,
  createSuccessFormState,
  getFriendlyServerError,
  type FormActionState,
} from "@/lib/forms/actionState";
import { logAuditEvent } from "@/lib/audit/logAuditEvent";
import { prisma } from "@/lib/prisma";
import { requireSuperAdminAccess } from "@/lib/permissions/requireSuperAdminAccess";

type FieldName = "userId" | "role";

export type ChangeUserRoleState = FormActionState<FieldName>;

type ChangeUserRoleResult =
  | {
      status: "error";
      message: string;
    }
  | {
      status: "success";
      message: string;
    };

const ASSIGNABLE_ROLES: UserRole[] = [
  UserRole.USER,
  UserRole.MODERATOR,
  UserRole.ADMIN,
];

export async function changeUserRoleAction(
  _previousState: ChangeUserRoleState,
  formData: FormData,
): Promise<ChangeUserRoleState> {
  const { userId: actorUserId } = await requireSuperAdminAccess();

  const parsedUserId = formData.get("userId");
  const parsedRole = formData.get("role");

  if (typeof parsedUserId !== "string" || !parsedUserId.trim()) {
    return createErrorFormState("Please select a valid user.");
  }

  if (typeof parsedRole !== "string" || !parsedRole.trim()) {
    return createErrorFormState("Please select a valid role.");
  }

  const targetUserId = parsedUserId.trim();

  if (targetUserId === actorUserId) {
    return createErrorFormState("You cannot change your own account role.");
  }

  if (!ASSIGNABLE_ROLES.includes(parsedRole as UserRole)) {
    return createErrorFormState(
      "The selected role is not available for assignment.",
    );
  }

  const requestedRole = parsedRole as UserRole;

  try {
    const result = await prisma.$transaction(
      async (tx): Promise<ChangeUserRoleResult> => {
        const targetUser = await tx.user.findUnique({
          where: {
            id: targetUserId,
          },
          select: {
            id: true,
            role: true,
            isDeleted: true,
            isSuspended: true,
            accountStatus: true,
          },
        });

        if (!targetUser) {
          return {
            status: "error",
            message: "User not found.",
          };
        }

        if (
          targetUser.isDeleted ||
          targetUser.accountStatus === UserAccountStatus.DELETED
        ) {
          return {
            status: "error",
            message: "Deleted accounts cannot have their roles changed.",
          };
        }

        if (targetUser.role === requestedRole) {
          return {
            status: "success",
            message: "The user already has this role.",
          };
        }

        if (
          targetUser.role === UserRole.SUPER_ADMIN &&
          !targetUser.isSuspended &&
          targetUser.accountStatus === UserAccountStatus.ACTIVE
        ) {
          const activeSuperAdminCount = await tx.user.count({
            where: {
              role: UserRole.SUPER_ADMIN,
              isDeleted: false,
              isSuspended: false,
              accountStatus: UserAccountStatus.ACTIVE,
            },
          });

          if (activeSuperAdminCount <= 1) {
            return {
              status: "error",
              message:
                "You cannot change the role of the last active Super Admin.",
            };
          }
        }

        await tx.user.update({
          where: {
            id: targetUser.id,
          },
          data: {
            role: requestedRole,
          },
        });

        await logAuditEvent({
          actorUserId,
          action: "USER_ROLE_CHANGED",
          entityType: "USER",
          entityId: targetUser.id,
          description: "User role changed by a super administrator.",
          metadata: {
            previousRole: targetUser.role,
            newRole: requestedRole,
          },
          db: tx,
        });

        return {
          status: "success",
          message: "User role updated successfully.",
        };
      },
      {
        isolationLevel: "Serializable",
      },
    );

    if (result.status === "error") {
      return createErrorFormState(result.message);
    }

    revalidatePath("/account/dashboard/super-admin/users");
    revalidatePath("/account/dashboard/super-admin/admins");
    revalidatePath("/account/dashboard/super-admin/moderators");
    revalidatePath("/account/dashboard/admin/users");
    revalidatePath("/account/dashboard/super-admin/system-health");

    return createSuccessFormState(result.message);
  } catch (error) {
    return createErrorFormState(
      getFriendlyServerError(
        error,
        "Unable to change this user's role right now.",
      ),
    );
  }
}
