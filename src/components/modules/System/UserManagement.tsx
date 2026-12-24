import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Download,
  Edit2,
  Filter,
  GitBranch,
  MoreVertical,
  Plus,
  Printer,
  Search,
  Shield,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import { IBranchApiItem, useGetAllBranchesQuery } from "@/redux/features/branch/branch.api";
import { IVendorRoleItem, useGetAllRolesQuery } from "@/redux/features/role/role.api";
import {
  useCreateTeamMemberMutation,
  useGetAllUserQuery,
  useRemoveUserMutation,
  useUpdateUserMutation,
} from "@/redux/features/user/user.api";
import { IVendorItem, useGetAllVendorsQuery } from "@/redux/features/vendor/vendor.api";
import { IApiError, IUser } from "@/types";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

const DEPARTMENTS = [
  "Administration",
  "Management",
  "Sales & POS",
  "Inventory & Warehouse",
  "Finance & Accounts",
  "Purchase",
  "HRM",
  "IT & Support",
];

const ROLE_BADGE_MAP: Record<string, string> = {
  SUPER_ADMIN:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40",
  VENDOR:
    "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/40",
  ADMIN:
    "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/40",
  BRANCH_MANAGER:
    "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  STAFF:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  USER:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
};

export default function UserManagement() {
  const {
    currentUser,
    vendorId: myVendorId,
    isSuperAdmin,
    isVendorOwner,
    isVendorAdmin,
    isBranchManager,
    can,
  } = usePermissions();

  const canCreateMember =
    isSuperAdmin || isVendorOwner || isVendorAdmin || can("User Administration", "create");
  const canEditMember =
    isSuperAdmin || isVendorOwner || isVendorAdmin || can("User Administration", "edit");
  const canDeleteMember =
    isSuperAdmin || isVendorOwner || isVendorAdmin || can("User Administration", "delete");

  const { data: usersRes, isLoading } = useGetAllUserQuery(
    { limit: "200" },
    { skip: !currentUser?.email }
  );
  const { data: rolesRes } = useGetAllRolesQuery(
    { limit: "100" },
    { skip: !currentUser?.email }
  );
  const { data: branchesRes } = useGetAllBranchesQuery(
    { limit: "200" },
    { skip: !currentUser?.email }
  );
  const { data: vendorsRes } = useGetAllVendorsQuery(
    { limit: "100" },
    { skip: !isSuperAdmin }
  );

  const [createTeamMember, { isLoading: isCreating }] = useCreateTeamMemberMutation();
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [removeUser, { isLoading: isDeleting }] = useRemoveUserMutation();

  const users: IUser[] = useMemo(() => {
    const raw = usersRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [usersRes]);

  const roles: IVendorRoleItem[] = useMemo(() => {
    const raw = rolesRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [rolesRes]);

  const allBranches: IBranchApiItem[] = useMemo(() => {
    const raw = branchesRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [branchesRes]);

  const vendors: IVendorItem[] = useMemo(() => {
    const raw = vendorsRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [vendorsRes]);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [openActionId, setOpenActionId] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<IUser | null>(null);
  const [deletingUser, setDeletingUser] = useState<IUser | null>(null);

  // Form State
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formDepartment, setFormDepartment] = useState("Management");
  const [formVendorId, setFormVendorId] = useState("");
  const [formCustomRoleId, setFormCustomRoleId] = useState("");
  const [formBaseRole, setFormBaseRole] = useState<"ADMIN" | "BRANCH_MANAGER" | "STAFF">("ADMIN");
  const [formPrimaryBranchId, setFormPrimaryBranchId] = useState("");
  const [formBranchIds, setFormBranchIds] = useState<string[]>([]);
  const [formPassword, setFormPassword] = useState("");
  const [formStatus, setFormStatus] = useState<"ACTIVE" | "INACTIVE" | "BLOCKED">("ACTIVE");

  const vendorBranches = useMemo(() => {
    const targetVendor = isSuperAdmin ? formVendorId : myVendorId;
    return allBranches.filter((b) => {
      if (b.status !== "Active") return false;
      if (!targetVendor) return true;
      const bVendor = typeof b.vendor === "object" ? b.vendor?._id : b.vendor;
      return bVendor === targetVendor;
    });
  }, [allBranches, isSuperAdmin, formVendorId, myVendorId]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return users.filter((u) => {
      const customRoleName =
        typeof u.customRole === "object" ? u.customRole?.name || "" : "";
      const matchSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone && u.phone.toLowerCase().includes(q)) ||
        (u.department && u.department.toLowerCase().includes(q)) ||
        u.role.toLowerCase().includes(q) ||
        customRoleName.toLowerCase().includes(q);
      if (!matchSearch) return false;
      if (statusFilter !== "all" && u.isActive !== statusFilter) return false;
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      return true;
    });
  }, [users, searchQuery, statusFilter, roleFilter]);

  const handleOpenCreate = () => {
    const defaultRole =
      roles.find((r) => r.baseRole === (isBranchManager ? "STAFF" : "ADMIN")) || roles[0];

    setEditingUser(null);
    setFormName("");
    setFormEmail("");
    setFormPhone("");
    setFormDepartment("Management");
    setFormVendorId(myVendorId || vendors[0]?._id || "");
    setFormCustomRoleId(defaultRole?._id || "");
    setFormBaseRole(
      isBranchManager
        ? "STAFF"
        : defaultRole?.baseRole === "ADMIN" ||
          defaultRole?.baseRole === "BRANCH_MANAGER" ||
          defaultRole?.baseRole === "STAFF"
        ? defaultRole.baseRole
        : "ADMIN"
    );
    setFormPrimaryBranchId("");
    setFormBranchIds([]);
    setFormPassword("");
    setFormStatus("ACTIVE");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (u: IUser) => {
    const uVendor = typeof u.vendor === "object" ? u.vendor?._id : u.vendor;
    const uBranch = typeof u.branch === "object" ? u.branch?._id : u.branch;
    const uBranches = Array.isArray(u.branches)
      ? u.branches.map((b) => (typeof b === "object" ? b._id : b))
      : [];
    const uCustomRole =
      typeof u.customRole === "object" ? u.customRole?._id : u.customRole;

    setEditingUser(u);
    setFormName(u.name);
    setFormEmail(u.email);
    setFormPhone(u.phone || "");
    setFormDepartment(u.department || "Management");
    setFormVendorId(uVendor || myVendorId || "");
    setFormCustomRoleId(uCustomRole || "");
    setFormBaseRole(
      u.role === "ADMIN" || u.role === "BRANCH_MANAGER" || u.role === "STAFF"
        ? u.role
        : "STAFF"
    );
    setFormPrimaryBranchId(uBranch || "");
    setFormBranchIds(uBranches);
    setFormPassword("");
    setFormStatus(u.isActive || "ACTIVE");
    setOpenActionId(null);
    setIsModalOpen(true);
  };

  const handleSelectCustomRole = (roleId: string) => {
    setFormCustomRoleId(roleId);
    const matched = roles.find((r) => r._id === roleId);
    if (
      matched &&
      (matched.baseRole === "ADMIN" ||
        matched.baseRole === "BRANCH_MANAGER" ||
        matched.baseRole === "STAFF")
    ) {
      setFormBaseRole(matched.baseRole);
    }
  };

  const handleToggleBranch = (branchId: string) => {
    setFormBranchIds((prev) =>
      prev.includes(branchId)
        ? prev.filter((id) => id !== branchId)
        : [...prev, branchId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim()) {
      toast.error("Name and email are required.");
      return;
    }

    if (!editingUser && formPassword.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    const effectiveBranches = [...formBranchIds];
    if (formPrimaryBranchId && !effectiveBranches.includes(formPrimaryBranchId)) {
      effectiveBranches.unshift(formPrimaryBranchId);
    }

    try {
      if (editingUser) {
        await updateUser({
          userId: editingUser._id,
          userInfo: {
            name: formName.trim(),
            phone: formPhone.trim() || undefined,
            department: formDepartment,
            role: formBaseRole,
            customRole: formCustomRoleId || null,
            branch: formPrimaryBranchId || null,
            branches: effectiveBranches,
            isActive: formStatus,
          },
        }).unwrap();
        toast.success(`Team member "${formName.trim()}" updated!`);
      } else {
        await createTeamMember({
          name: formName.trim(),
          email: formEmail.trim(),
          password: formPassword,
          phone: formPhone.trim() || undefined,
          department: formDepartment,
          role: formBaseRole,
          ...(isSuperAdmin && formVendorId ? { vendor: formVendorId } : {}),
          ...(formCustomRoleId ? { customRole: formCustomRoleId } : {}),
          ...(formPrimaryBranchId ? { branch: formPrimaryBranchId } : {}),
          ...(effectiveBranches.length > 0 ? { branches: effectiveBranches } : {}),
          isActive: formStatus,
        }).unwrap();
        toast.success(`Team member "${formName.trim()}" created!`);
      }

      setIsModalOpen(false);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save team member."));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    try {
      await removeUser(deletingUser._id).unwrap();
      toast.success(`Member "${deletingUser.name}" removed.`);
      setDeletingUser(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete team member."));
    }
  };

  const handleExportCSV = () => {
    const headers = ["Name", "Email", "Phone", "Role", "Custom Role", "Department", "Status"];
    const rows = filteredUsers.map((u) => [
      `"${u.name}"`,
      u.email,
      `"${u.phone || ""}"`,
      u.role,
      `"${typeof u.customRole === "object" ? u.customRole?.name || "" : ""}"`,
      `"${u.department || ""}"`,
      u.isActive,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Team_Users_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Team users exported to CSV!");
  };

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Team & User Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Create multiple Vendor Admins, Branch Managers, Accountants & Staff with branch & role-based permissions.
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
          {canCreateMember && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#0c6760] hover:bg-[#09544e] text-white shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Team Member</span>
            </button>
          )}
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-800 rounded-md shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, role, department..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
              isFilterOpen || statusFilter !== "all" || roleFilter !== "all"
                ? "bg-[#0c6760]/10 border-[#0c6760] text-[#0c6760]"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filter</span>
          </button>
        </div>

        {isFilterOpen && (
          <div className="p-4 bg-slate-50/70 dark:bg-[#12141c] border-b border-slate-100 dark:border-slate-800 flex flex-wrap gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Role
              </label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
              >
                <option value="all">All Roles</option>
                <option value="VENDOR">Vendor Owner</option>
                <option value="ADMIN">Vendor Admin</option>
                <option value="BRANCH_MANAGER">Branch Manager</option>
                <option value="STAFF">Staff</option>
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
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="BLOCKED">Blocked</option>
              </select>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#14161f]/60 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th className="py-3.5 px-4">Team Member</th>
                <th className="py-3.5 px-4">Role & Permission</th>
                <th className="py-3.5 px-4">Assigned Branches</th>
                <th className="py-3.5 px-4">Department / Phone</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                    Loading team members...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-sm">
                    No users found.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const customRoleObj =
                    typeof u.customRole === "object" ? u.customRole : undefined;
                  const vendorName =
                    typeof u.vendor === "object" ? u.vendor?.name : undefined;
                  const assignedBranches = Array.isArray(u.branches)
                    ? u.branches
                        .map((b) => (typeof b === "object" ? b.branchName : b))
                        .filter(Boolean)
                    : [];
                  const primaryBranch =
                    typeof u.branch === "object" ? u.branch?.branchName : undefined;
                  if (primaryBranch && !assignedBranches.includes(primaryBranch)) {
                    assignedBranches.unshift(primaryBranch);
                  }

                  return (
                    <tr
                      key={u._id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#0c6760] text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitials(u.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white truncate">
                              {u.name}
                            </p>
                            <p className="text-xs text-slate-500 truncate">{u.email}</p>
                            {isSuperAdmin && vendorName && (
                              <p className="text-[11px] text-teal-600 dark:text-teal-400 flex items-center gap-1 mt-0.5">
                                <Building2 className="w-3 h-3" />
                                {vendorName}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold border ${
                              ROLE_BADGE_MAP[u.role] || ROLE_BADGE_MAP.STAFF
                            }`}
                          >
                            <Shield className="w-3 h-3" />
                            {u.role === "ADMIN" && u.vendor
                              ? "VENDOR ADMIN"
                              : u.role}
                          </span>
                          {customRoleObj?.name && (
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              Profile: <strong>{customRoleObj.name}</strong>
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs">
                        {assignedBranches.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {assignedBranches.slice(0, 3).map((bName, i) => (
                              <span
                                key={i}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px]"
                              >
                                <GitBranch className="w-3 h-3 text-slate-400" />
                                {bName}
                              </span>
                            ))}
                            {assignedBranches.length > 3 && (
                              <span className="text-[11px] text-slate-400">
                                +{assignedBranches.length - 3} more
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">
                            {u.role === "VENDOR" || u.role === "ADMIN" || u.role === "SUPER_ADMIN"
                              ? "All Company Branches"
                              : "Unassigned"}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        <p className="font-medium">{u.department || "General"}</p>
                        <p className="text-slate-400 font-mono">{u.phone || "N/A"}</p>
                      </td>

                      <td className="py-3.5 px-4">
                        {u.isActive === "ACTIVE" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                            <CheckCircle2 className="w-3 h-3" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40">
                            <AlertCircle className="w-3 h-3" />
                            {u.isActive}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center relative">
                          {(canEditMember || canDeleteMember) && u.role !== "SUPER_ADMIN" && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenActionId(openActionId === u._id ? null : u._id)
                                }
                                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>

                              {openActionId === u._id && (
                                <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl py-1 z-30 text-xs">
                                  {canEditMember && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEdit(u)}
                                      className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left font-medium"
                                    >
                                      <Edit2 className="w-3.5 h-3.5 text-emerald-500" />
                                      <span>Edit Role / Branches</span>
                                    </button>
                                  )}
                                  {canDeleteMember && u._id !== currentUser?._id && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenActionId(null);
                                        setDeletingUser(u);
                                      }}
                                      className="w-full flex items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-left font-medium border-t border-slate-100 dark:border-slate-800"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Remove Member</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT TEAM MEMBER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-2xl rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-md bg-[#0c6760]/10 text-[#0c6760]">
                  <UserPlus className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {editingUser
                      ? `Edit Member: ${editingUser.name}`
                      : "Add Admin / Branch Manager / Staff"}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Assign role permissions and one or more branches within your company
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
              {isSuperAdmin && !editingUser && (
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Company / Vendor
                  </label>
                  <select
                    value={formVendorId}
                    onChange={(e) => setFormVendorId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="">Platform Level (Global)</option>
                    {vendors.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Nusrat Jahan"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(editingUser)}
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="manager@company.com"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Phone</label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="+88017..."
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Department</label>
                  <select
                    value={formDepartment}
                    onChange={(e) => setFormDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) =>
                      setFormStatus(e.target.value as "ACTIVE" | "INACTIVE" | "BLOCKED")
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                    <option value="BLOCKED">Blocked</option>
                  </select>
                </div>
              </div>

              {!editingUser && (
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              )}

              {/* Role & Permission Profile */}
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Role & Permissions
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Permission Profile (Custom Role)
                    </label>
                    <select
                      value={formCustomRoleId}
                      onChange={(e) => handleSelectCustomRole(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      <option value="">-- Use Default Tier Permissions --</option>
                      {roles.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.name} ({r.baseRole})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Access Tier
                    </label>
                    <select
                      value={formBaseRole}
                      disabled={isBranchManager}
                      onChange={(e) =>
                        setFormBaseRole(
                          e.target.value as "ADMIN" | "BRANCH_MANAGER" | "STAFF"
                        )
                      }
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      {!isBranchManager && <option value="ADMIN">Vendor Admin</option>}
                      {!isBranchManager && (
                        <option value="BRANCH_MANAGER">Branch Manager</option>
                      )}
                      <option value="STAFF">Staff / Member</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Branch Assignment */}
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Branch Access
                  </p>
                  <span className="text-[11px] text-slate-400">
                    {formBaseRole === "ADMIN"
                      ? "Leave empty for all company branches, or select specific branches"
                      : "Assign primary and permitted branches"}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">
                    Primary Branch
                  </label>
                  <select
                    value={formPrimaryBranchId}
                    onChange={(e) => setFormPrimaryBranchId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="">
                      {formBaseRole === "ADMIN"
                        ? "All Company Branches"
                        : "-- Select Primary Branch --"}
                    </option>
                    {vendorBranches.map((br) => (
                      <option key={br._id} value={br._id}>
                        {br.branchName} ({br.branchCode})
                      </option>
                    ))}
                  </select>
                </div>

                {vendorBranches.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium mb-1.5">
                      Allowed Branches (Multi-Branch Access)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
                      {vendorBranches.map((br) => (
                        <label
                          key={br._id}
                          className="flex items-center gap-2 px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] text-xs cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={formBranchIds.includes(br._id)}
                            onChange={() => handleToggleBranch(br._id)}
                            className="rounded border-slate-300 text-[#0c6760]"
                          />
                          <span className="truncate font-medium">
                            {br.branchName}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 ml-auto">
                            {br.branchCode}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#0c6760] hover:bg-[#09544e] rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {isCreating || isUpdating
                    ? "Saving..."
                    : editingUser
                    ? "Save Changes"
                    : "Create Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-sm rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Remove Team Member
            </h3>
            <p className="text-xs text-slate-500">
              Are you sure you want to remove{" "}
              <strong>{deletingUser.name}</strong> ({deletingUser.email})?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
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
                {isDeleting ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
