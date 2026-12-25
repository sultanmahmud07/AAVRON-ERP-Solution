import React, { useState, useRef, useEffect, useMemo } from "react";
import { Building2, Check, GitBranch, MoreHorizontal, Plus, Store } from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import { IVendorItem, useGetAllVendorsQuery } from "@/redux/features/vendor/vendor.api";
import { IBranchApiItem, useGetAllBranchesQuery } from "@/redux/features/branch/branch.api";
import { baseApi } from "@/redux/baseApi";
import { useAppDispatch } from "@/redux/hook";
import {
  ActiveTenantState,
  getActiveTenant,
  setActiveTenant,
  TENANT_CHANGED_EVENT,
} from "@/utils/tenantContext";

const ICON_BG_PALETTE = [
  "bg-fuchsia-600",
  "bg-teal-600",
  "bg-blue-600",
  "bg-amber-600",
  "bg-indigo-600",
];

export const CompanySelector: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTenant, setActiveTenantState] = useState<ActiveTenantState>(() =>
    getActiveTenant()
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const { currentUser, isSuperAdmin, isVendorOwner, isVendorAdmin } = usePermissions();
  const isVendor = isVendorOwner || isVendorAdmin;

  const { data: vendorsRes } = useGetAllVendorsQuery(undefined, {
    skip: !currentUser?.email,
  });

  const { data: branchesRes } = useGetAllBranchesQuery(
    activeTenant.vendorId ? { vendor: activeTenant.vendorId } : undefined,
    { skip: !currentUser?.email }
  );

  const vendors: IVendorItem[] = useMemo(() => {
    const list = vendorsRes?.data;
    return Array.isArray(list) ? list : [];
  }, [vendorsRes]);

  const branches: IBranchApiItem[] = useMemo(() => {
    const list = branchesRes?.data;
    return Array.isArray(list) ? list : [];
  }, [branchesRes]);

  const activeBranches = useMemo(
    () => branches.filter((b) => b.status === "Active"),
    [branches]
  );

  // Sync from storage events triggered elsewhere (e.g., VendorsPage)
  useEffect(() => {
    const onTenantChange = (e: Event) => {
      const detail = (e as CustomEvent<ActiveTenantState>).detail;
      setActiveTenantState(detail || getActiveTenant());
    };
    window.addEventListener(TENANT_CHANGED_EVENT, onTenantChange);
    return () => window.removeEventListener(TENANT_CHANGED_EVENT, onTenantChange);
  }, []);

  // Initialize vendor/branch for Vendor or Branch Manager accounts automatically
  useEffect(() => {
    if (!currentUser) return;

    const userVendorId =
      typeof currentUser.vendor === "string"
        ? currentUser.vendor
        : currentUser.vendor?._id;
    const userVendorName =
      typeof currentUser.vendor === "object" ? currentUser.vendor?.name : undefined;
    const userBranchId =
      typeof currentUser.branch === "string"
        ? currentUser.branch
        : currentUser.branch?._id;
    const userBranchName =
      typeof currentUser.branch === "object"
        ? currentUser.branch?.branchName
        : undefined;

    if (!isSuperAdmin && userVendorId && activeTenant.vendorId !== userVendorId) {
      const next: ActiveTenantState = {
        vendorId: userVendorId,
        vendorName: userVendorName || vendors[0]?.name || "My Company",
        branchId: userBranchId,
        branchName: userBranchName,
      };
      setActiveTenant(next);
      setActiveTenantState(next);
    } else if (
      isSuperAdmin &&
      !activeTenant.vendorId &&
      vendors.length > 0 &&
      !currentUser.vendor
    ) {
      // Keep "All Vendors" by default for Super Admin unless chosen
    }
  }, [currentUser, isSuperAdmin, activeTenant.vendorId, vendors]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedVendor = vendors.find((v) => v._id === activeTenant.vendorId);
  const selectedBranch = branches.find((b) => b._id === activeTenant.branchId);

  const displayLabel = selectedBranch
    ? `${selectedVendor?.shortName || selectedVendor?.name || "Company"} • ${selectedBranch.branchName}`
    : selectedVendor
    ? selectedVendor.name
    : activeTenant.vendorName
    ? activeTenant.vendorName
    : isSuperAdmin
    ? "All Vendors (Global)"
    : "Select Workspace";

  const shortLabel = selectedVendor?.shortName || selectedVendor?.name || "ERP";

  const switchWorkspace = (next: ActiveTenantState, message: string) => {
    setActiveTenant(next);
    setActiveTenantState(next);
    dispatch(
      baseApi.util.invalidateTags([
        "PRODUCT",
        "CATEGORY",
        "SUBCATEGORY",
        "BRAND",
        "VARIANT",
        "SUPPLIER",
        "WAREHOUSE",
        "CMS",
        "BRANCH",
        "USER",
        "ROLE",
        "CUSTOMER",
      ])
    );
    setIsOpen(false);
    toast.success(message);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#181a24] hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-all shadow-xs text-left cursor-pointer"
        aria-expanded={isOpen}
        title={`Active Workspace: ${displayLabel}`}
      >
        <div className="w-5 h-5 rounded-md bg-teal-600 text-white flex items-center justify-center shrink-0">
          <Building2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
        </div>
        <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 max-w-[90px] sm:max-w-[180px] md:max-w-[220px] truncate">
          <span className="inline sm:hidden">{shortLabel}</span>
          <span className="hidden sm:inline">{displayLabel}</span>
        </span>
        <MoreHorizontal className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0" />
      </button>

      {isOpen && (
        <div
          className="sm:hidden fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-2xs"
          onClick={() => setIsOpen(false)}
        />
      )}

      {isOpen && (
        <div className="fixed sm:absolute left-3 sm:left-0 top-[60px] sm:top-full mt-2 w-[calc(100vw-24px)] sm:w-72 max-w-xs rounded-md bg-white dark:bg-[#181a24] shadow-2xl border border-slate-200/80 dark:border-slate-800 p-2 z-50 animate-in fade-in zoom-in-95 max-h-[80vh] overflow-y-auto">
          {isSuperAdmin && (
            <>
              <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Companies / Vendors
              </div>
              <div className="space-y-1 mb-2">
                <button
                  onClick={() => switchWorkspace({}, "Switched to All Vendors (Global)")}
                  className={`w-full flex items-center justify-between p-2 rounded-md text-left transition-all cursor-pointer ${
                    !activeTenant.vendorId
                      ? "bg-teal-50 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-slate-700 text-white flex items-center justify-center shrink-0">
                      <Store className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold leading-tight truncate">
                        All Vendors (Platform)
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        Super Admin Global View
                      </p>
                    </div>
                  </div>
                  {!activeTenant.vendorId && (
                    <Check className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 ml-2" />
                  )}
                </button>

                {vendors.map((v, idx) => {
                  const isSelected = activeTenant.vendorId === v._id;
                  const bgClass = ICON_BG_PALETTE[idx % ICON_BG_PALETTE.length];
                  return (
                    <button
                      key={v._id}
                      onClick={() =>
                        switchWorkspace(
                          { vendorId: v._id, vendorName: v.name },
                          `Switched workspace to ${v.name}`
                        )
                      }
                      className={`w-full flex items-center justify-between p-2 rounded-md text-left transition-all cursor-pointer ${
                        isSelected
                          ? "bg-teal-50 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-lg ${bgClass} text-white flex items-center justify-center shrink-0`}
                        >
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold leading-tight truncate">
                            {v.name}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {v.businessType || "Enterprise"} • {v.status}
                          </p>
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 ml-2" />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Branch Switcher */}
          {(activeBranches.length > 0 || activeTenant.vendorId) && (
            <>
              <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-t border-slate-100 dark:border-slate-800 mt-1 pt-2">
                Active Branches
              </div>
              <div className="space-y-1">
                {activeTenant.vendorId && (
                  <button
                    onClick={() =>
                      switchWorkspace(
                        {
                          vendorId: activeTenant.vendorId,
                          vendorName: activeTenant.vendorName,
                        },
                        "Viewing all branches for company"
                      )
                    }
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left text-xs cursor-pointer ${
                      !activeTenant.branchId
                        ? "bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 font-semibold"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <GitBranch className="w-3.5 h-3.5 text-slate-400" />
                      All Company Branches
                    </span>
                    {!activeTenant.branchId && (
                      <Check className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    )}
                  </button>
                )}

                {activeBranches.map((br) => {
                  const isBrSelected = activeTenant.branchId === br._id;
                  return (
                    <button
                      key={br._id}
                      onClick={() => {
                        const vId =
                          typeof br.vendor === "object"
                            ? br.vendor?._id
                            : br.vendor || activeTenant.vendorId;
                        const vName =
                          typeof br.vendor === "object"
                            ? br.vendor?.name
                            : activeTenant.vendorName;
                        switchWorkspace(
                          {
                            vendorId: vId,
                            vendorName: vName,
                            branchId: br._id,
                            branchName: br.branchName,
                          },
                          `Switched active branch to ${br.branchName}`
                        );
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left text-xs cursor-pointer ${
                        isBrSelected
                          ? "bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 font-semibold"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      <span className="truncate">
                        {br.branchName}{" "}
                        <span className="text-[10px] text-slate-400 font-mono">
                          ({br.branchCode})
                        </span>
                      </span>
                      {isBrSelected && (
                        <Check className="w-3.5 h-3.5 text-teal-600 shrink-0 ml-2" />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Role-based Footer Actions */}
          {(isSuperAdmin || isVendor) && (
            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
              {isSuperAdmin && (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    navigate("/system/vendors");
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/30 rounded-md transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add / Manage Vendors</span>
                </button>
              )}
              <button
                onClick={() => {
                  setIsOpen(false);
                  navigate("/system/branch");
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 rounded-md transition-colors cursor-pointer"
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>
                  {isSuperAdmin ? "Manage & Approve Branches" : "Request / Manage Branches"}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CompanySelector;
