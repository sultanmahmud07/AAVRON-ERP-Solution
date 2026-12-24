import { useCallback, useMemo } from "react";
import { useUserInfoQuery } from "@/redux/features/auth/auth.api";
import { ICustomRoleRef, IModulePermission, IUser } from "@/types";

export type TPermissionAction = keyof IModulePermission;

export function usePermissions() {
  const { data: meData, isLoading } = useUserInfoQuery(undefined);
  const currentUser = meData?.data as IUser | undefined;

  const userRole = currentUser?.role || "";
  const vendorId =
    typeof currentUser?.vendor === "string"
      ? currentUser.vendor
      : currentUser?.vendor?._id;

  const isSuperAdmin = userRole === "SUPER_ADMIN";
  const isPlatformAdmin = isSuperAdmin || (userRole === "ADMIN" && !vendorId);
  const isVendorOwner = userRole === "VENDOR";
  const isVendorAdmin = userRole === "ADMIN" && Boolean(vendorId);
  const isBranchManager = userRole === "BRANCH_MANAGER";
  const isStaff = userRole === "STAFF";

  const customRole = useMemo(() => {
    if (!currentUser?.customRole || typeof currentUser.customRole === "string") {
      return undefined;
    }
    return currentUser.customRole as ICustomRoleRef;
  }, [currentUser]);

  const can = useCallback(
    (moduleName: string, action: TPermissionAction = "view"): boolean => {
      if (!currentUser) return false;

      // Platform Super Admin & Vendor Owner always have full access to their scope
      if (isPlatformAdmin || isVendorOwner) return true;

      // Check per-user override first
      const userOverride = currentUser.permissions?.[moduleName]?.[action];
      if (typeof userOverride === "boolean") return userOverride;

      // Check assigned Custom Role permission matrix
      if (
        customRole &&
        customRole.status !== "Inactive" &&
        customRole.permissions?.[moduleName]
      ) {
        return Boolean(customRole.permissions[moduleName][action]);
      }

      // Fallback defaults when no customRole is assigned
      if (isVendorAdmin) return true;
      if (isBranchManager) return action !== "delete";
      if (isStaff) return action === "view";

      return false;
    },
    [
      currentUser,
      isPlatformAdmin,
      isVendorOwner,
      customRole,
      isVendorAdmin,
      isBranchManager,
      isStaff,
    ]
  );

  return {
    currentUser,
    userRole,
    vendorId,
    customRole,
    isLoading,
    isSuperAdmin,
    isPlatformAdmin,
    isVendorOwner,
    isVendorAdmin,
    isBranchManager,
    isStaff,
    can,
  };
}
