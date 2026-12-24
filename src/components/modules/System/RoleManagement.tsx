import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  Download,
  Edit2,
  Filter,
  MoreVertical,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import {
  ERP_PERMISSION_MODULES,
  IVendorRoleItem,
  useCreateRoleMutation,
  useDeleteRoleMutation,
  useGetAllRolesQuery,
  useUpdateRoleMutation,
} from "@/redux/features/role/role.api";
import { IApiError, IModulePermission } from "@/types";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

const BASE_ROLE_LABEL: Record<string, string> = {
  ADMIN: "Vendor Admin",
  BRANCH_MANAGER: "Branch Manager",
  STAFF: "Staff / Member",
  VENDOR: "Vendor Owner",
};

const BASE_ROLE_BADGE: Record<string, string> = {
  ADMIN:
    "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/40",
  BRANCH_MANAGER:
    "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  STAFF:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

export default function RoleManagement() {
  const { currentUser, isSuperAdmin, isVendorOwner, can } = usePermissions();
  const canManageRoles =
    isSuperAdmin ||
    isVendorOwner ||
    can("User Administration", "edit") ||
    can("User Administration", "create");

  const { data: rolesRes, isLoading } = useGetAllRolesQuery(
    { limit: "100" },
    { skip: !currentUser?.email }
  );

  const [createRole, { isLoading: isCreating }] = useCreateRoleMutation();
  const [updateRole, { isLoading: isUpdating }] = useUpdateRoleMutation();
  const [deleteRole, { isLoading: isDeleting }] = useDeleteRoleMutation();

  const roles: IVendorRoleItem[] = useMemo(() => {
    const raw = rolesRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [rolesRes]);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [baseRoleFilter, setBaseRoleFilter] = useState<string>("all");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [openActionId, setOpenActionId] = useState<string | null>(null);

  // Create / Edit Role Modal
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<IVendorRoleItem | null>(null);
  const [formRoleName, setFormRoleName] = useState("");
  const [formBaseRole, setFormBaseRole] = useState<"ADMIN" | "BRANCH_MANAGER" | "STAFF">("STAFF");
  const [formRoleStatus, setFormRoleStatus] = useState<"Active" | "Inactive">("Active");
  const [formRoleDescription, setFormRoleDescription] = useState("");

  // Permissions Matrix Modal
  const [activePermRole, setActivePermRole] = useState<IVendorRoleItem | null>(null);
  const [rolePermissions, setRolePermissions] = useState<
    Record<string, IModulePermission>
  >({});

  // Delete Confirm Modal
  const [deletingRole, setDeletingRole] = useState<IVendorRoleItem | null>(null);

  const filteredRoles = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return roles.filter((r) => {
      const matchSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        (r.description && r.description.toLowerCase().includes(q)) ||
        r.baseRole.toLowerCase().includes(q);
      if (!matchSearch) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (baseRoleFilter !== "all" && r.baseRole !== baseRoleFilter) return false;
      return true;
    });
  }, [roles, searchQuery, statusFilter, baseRoleFilter]);

  const countEnabledModules = (r: IVendorRoleItem) => {
    return ERP_PERMISSION_MODULES.filter((mod) => r.permissions?.[mod]?.view).length;
  };

  const handleOpenCreateRole = () => {
    setEditingRole(null);
    setFormRoleName("");
    setFormBaseRole("BRANCH_MANAGER");
    setFormRoleStatus("Active");
    setFormRoleDescription("");
    setIsRoleModalOpen(true);
  };

  const handleOpenEditRole = (roleItem: IVendorRoleItem) => {
    setEditingRole(roleItem);
    setFormRoleName(roleItem.name);
    setFormBaseRole(
      roleItem.baseRole === "ADMIN" ||
        roleItem.baseRole === "BRANCH_MANAGER" ||
        roleItem.baseRole === "STAFF"
        ? roleItem.baseRole
        : "STAFF"
    );
    setFormRoleStatus(roleItem.status);
    setFormRoleDescription(roleItem.description || "");
    setOpenActionId(null);
    setIsRoleModalOpen(true);
  };

  const handleOpenPermissions = (roleItem: IVendorRoleItem) => {
    setActivePermRole(roleItem);
    const initialPerms: Record<string, IModulePermission> = {};
    ERP_PERMISSION_MODULES.forEach((mod) => {
      initialPerms[mod] = roleItem.permissions?.[mod] || {
        view: roleItem.baseRole === "ADMIN",
        create: roleItem.baseRole === "ADMIN",
        edit: roleItem.baseRole === "ADMIN",
        delete: roleItem.baseRole === "ADMIN",
        export: roleItem.baseRole === "ADMIN",
      };
    });
    setOpenActionId(null);
    setRolePermissions(initialPerms);
  };

  const handleTogglePerm = (moduleName: string, op: keyof IModulePermission) => {
    setRolePermissions((prev) => {
      const currentMod = prev[moduleName] || {
        view: false,
        create: false,
        edit: false,
        delete: false,
        export: false,
      };
      return {
        ...prev,
        [moduleName]: {
          ...currentMod,
          [op]: !currentMod[op],
        },
      };
    });
  };

  const handleToggleModuleAll = (moduleName: string) => {
    setRolePermissions((prev) => {
      const current = prev[moduleName];
      const allActive =
        current?.view &&
        current?.create &&
        current?.edit &&
        current?.delete &&
        current?.export;
      const nextVal = !allActive;
      return {
        ...prev,
        [moduleName]: {
          view: nextVal,
          create: nextVal,
          edit: nextVal,
          delete: nextVal,
          export: nextVal,
        },
      };
    });
  };

  const handleToggleAllGlobal = (enable: boolean) => {
    const updated: Record<string, IModulePermission> = {};
    ERP_PERMISSION_MODULES.forEach((mod) => {
      updated[mod] = {
        view: enable,
        create: enable,
        edit: enable,
        delete: enable,
        export: enable,
      };
    });
    setRolePermissions(updated);
  };

  const handleSavePermissions = async () => {
    if (!activePermRole) return;
    try {
      await updateRole({
        roleId: activePermRole._id,
        roleInfo: { permissions: rolePermissions },
      }).unwrap();
      toast.success(`Permissions for "${activePermRole.name}" saved!`);
      setActivePermRole(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update role permissions."));
    }
  };

  const handleFormSubmitRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formRoleName.trim()) {
      toast.error("Role name is required");
      return;
    }

    try {
      if (editingRole) {
        await updateRole({
          roleId: editingRole._id,
          roleInfo: {
            name: formRoleName.trim(),
            baseRole: formBaseRole,
            status: formRoleStatus,
            description: formRoleDescription.trim() || undefined,
          },
        }).unwrap();
        toast.success(`Role "${formRoleName.trim()}" updated successfully!`);
      } else {
        await createRole({
          name: formRoleName.trim(),
          baseRole: formBaseRole,
          status: formRoleStatus,
          description: formRoleDescription.trim() || undefined,
        }).unwrap();
        toast.success(`Role "${formRoleName.trim()}" created successfully!`);
      }
      setIsRoleModalOpen(false);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save role."));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRole) return;
    try {
      await deleteRole(deletingRole._id).unwrap();
      toast.success(`Role "${deletingRole.name}" deleted.`);
      setDeletingRole(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete role."));
      setDeletingRole(null);
    }
  };

  const handleExportCSV = () => {
    const headers = ["Role Name", "Base Tier", "Enabled Modules", "Status", "Description"];
    const rows = filteredRoles.map((r) => [
      `"${r.name}"`,
      `"${BASE_ROLE_LABEL[r.baseRole] || r.baseRole}"`,
      `${countEnabledModules(r)}/${ERP_PERMISSION_MODULES.length}`,
      r.status,
      `"${(r.description || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Vendor_Roles_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Roles exported to CSV!");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Roles & Permissions
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Define multiple Vendor Admins, Branch Managers, Cashiers, and Staff roles with module permissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181a24] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181a24] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
          {canManageRoles && (
            <button
              type="button"
              onClick={handleOpenCreateRole}
              className="flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#0c6760] hover:bg-[#09544e] text-white shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Role</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-800 rounded-md shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search role name, base role, or description..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0c6760]/30"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                isFilterOpen || statusFilter !== "all" || baseRoleFilter !== "all"
                  ? "bg-[#0c6760]/10 border-[#0c6760] text-[#0c6760]"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filter</span>
            </button>
          </div>
        </div>

        {isFilterOpen && (
          <div className="p-4 bg-slate-50/70 dark:bg-[#12141c] border-b border-slate-100 dark:border-slate-800 flex flex-wrap gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Base Access Tier
              </label>
              <select
                value={baseRoleFilter}
                onChange={(e) => setBaseRoleFilter(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
              >
                <option value="all">All Tiers</option>
                <option value="ADMIN">Vendor Admin</option>
                <option value="BRANCH_MANAGER">Branch Manager</option>
                <option value="STAFF">Staff / Member</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
              >
                <option value="all">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#14161f]/60 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th className="py-3.5 px-4">Role Name</th>
                <th className="py-3.5 px-4">Access Tier</th>
                <th className="py-3.5 px-4">Module Access</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-slate-400">
                    Loading vendor roles...
                  </td>
                </tr>
              ) : filteredRoles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400 text-sm">
                    No roles found.
                  </td>
                </tr>
              ) : (
                filteredRoles.map((r) => (
                  <tr
                    key={r._id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {r.name}
                        </span>
                        {r.isSystem && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                            Default
                          </span>
                        )}
                      </div>
                      {r.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                          {r.description}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${
                          BASE_ROLE_BADGE[r.baseRole] || BASE_ROLE_BADGE.STAFF
                        }`}
                      >
                        {BASE_ROLE_LABEL[r.baseRole] || r.baseRole}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-[#0c6760] dark:text-teal-400">
                        {countEnabledModules(r)}
                      </span>{" "}
                      / {ERP_PERMISSION_MODULES.length} modules
                    </td>

                    <td className="py-3.5 px-4">
                      {r.status === "Active" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                          <CheckCircle2 className="w-3 h-3" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40">
                          <AlertCircle className="w-3 h-3" />
                          Inactive
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5 relative">
                        <button
                          type="button"
                          onClick={() => handleOpenPermissions(r)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-[#0c6760]/30 text-[#0c6760] dark:text-teal-400 hover:bg-[#0c6760]/10 cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Permissions</span>
                        </button>

                        {canManageRoles && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenActionId(openActionId === r._id ? null : r._id)
                              }
                              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {openActionId === r._id && (
                              <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl py-1 z-30 text-xs">
                                <button
                                  type="button"
                                  onClick={() => handleOpenPermissions(r)}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left font-medium"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5 text-[#0c6760]" />
                                  <span>Edit Permissions</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditRole(r)}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left font-medium"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-blue-500" />
                                  <span>Edit Role Info</span>
                                </button>
                                {!r.isSystem && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenActionId(null);
                                      setDeletingRole(r);
                                    }}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-left font-medium border-t border-slate-100 dark:border-slate-800"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete Role</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE / EDIT ROLE MODAL */}
      {isRoleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-md rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingRole ? `Edit Role: ${editingRole.name}` : "Create Vendor Role"}
              </h2>
              <button
                type="button"
                onClick={() => setIsRoleModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmitRole} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Role Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formRoleName}
                  onChange={(e) => setFormRoleName(e.target.value)}
                  placeholder="e.g. Regional Branch Manager / Store Admin"
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    System Access Tier
                  </label>
                  <select
                    value={formBaseRole}
                    onChange={(e) =>
                      setFormBaseRole(
                        e.target.value as "ADMIN" | "BRANCH_MANAGER" | "STAFF"
                      )
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="ADMIN">Vendor Admin</option>
                    <option value="BRANCH_MANAGER">Branch Manager</option>
                    <option value="STAFF">Staff / Member</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={formRoleStatus}
                    onChange={(e) =>
                      setFormRoleStatus(e.target.value as "Active" | "Inactive")
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={formRoleDescription}
                  onChange={(e) => setFormRoleDescription(e.target.value)}
                  placeholder="Describe what responsibilities this role covers..."
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsRoleModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#0c6760] hover:bg-[#09544e] rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {isCreating || isUpdating ? "Saving..." : "Save Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PERMISSIONS MATRIX MODAL */}
      {activePermRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-4xl rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#0c6760]" />
                  <span>Permissions: {activePermRole.name}</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Tier: {BASE_ROLE_LABEL[activePermRole.baseRole] || activePermRole.baseRole} • Configure granular module permissions
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleAllGlobal(true)}
                  className="px-2.5 py-1 text-xs font-medium rounded border border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800/50 dark:text-emerald-400 cursor-pointer"
                >
                  Enable All
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleAllGlobal(false)}
                  className="px-2.5 py-1 text-xs font-medium rounded border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setActivePermRole(null)}
                  className="text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto flex-1 p-6">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500">
                    <th className="py-2.5 px-3">ERP Module</th>
                    <th className="py-2.5 px-3 text-center">View</th>
                    <th className="py-2.5 px-3 text-center">Create</th>
                    <th className="py-2.5 px-3 text-center">Edit</th>
                    <th className="py-2.5 px-3 text-center">Delete</th>
                    <th className="py-2.5 px-3 text-center">Export</th>
                    <th className="py-2.5 px-3 text-center">All</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  {ERP_PERMISSION_MODULES.map((mod) => {
                    const perm = rolePermissions[mod] || {
                      view: false,
                      create: false,
                      edit: false,
                      delete: false,
                      export: false,
                    };
                    const allChecked =
                      perm.view && perm.create && perm.edit && perm.delete && perm.export;

                    return (
                      <tr
                        key={mod}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/30"
                      >
                        <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200">
                          {mod}
                        </td>
                        {(["view", "create", "edit", "delete", "export"] as const).map(
                          (op) => (
                            <td key={op} className="py-3 px-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleTogglePerm(mod, op)}
                                className="inline-flex items-center justify-center text-[#0c6760] dark:text-teal-400 cursor-pointer"
                              >
                                {perm[op] ? (
                                  <CheckSquare className="w-4 h-4" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                                )}
                              </button>
                            </td>
                          )
                        )}
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleModuleAll(mod)}
                            className="px-2 py-0.5 text-[11px] rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {allChecked ? "Unset" : "Allow All"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActivePermRole(null)}
                className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                Cancel
              </button>
              {canManageRoles && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={handleSavePermissions}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#0c6760] hover:bg-[#09544e] rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {isUpdating ? "Saving..." : "Save Permissions"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DELETE ROLE MODAL */}
      {deletingRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-sm rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Delete Role
            </h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to delete role{" "}
              <strong>{deletingRole.name}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingRole(null)}
                className="px-4 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
