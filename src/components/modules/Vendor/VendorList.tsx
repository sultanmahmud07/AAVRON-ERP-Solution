import React, { useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Edit2,
  Eye,
  Mail,
  MapPin,
  MoreVertical,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  Store,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useUserInfoQuery } from "@/redux/features/auth/auth.api";
import { useGetAllUserQuery } from "@/redux/features/user/user.api";
import {
  IVendorItem,
  TVendorStatus,
  useCreateVendorMutation,
  useDeleteVendorMutation,
  useGetAllVendorsQuery,
  useUpdateVendorMutation,
  useUpdateVendorStatusMutation,
} from "@/redux/features/vendor/vendor.api";
import { baseApi } from "@/redux/baseApi";
import { useAppDispatch } from "@/redux/hook";
import { IApiError } from "@/types";
import { setActiveTenant } from "@/utils/tenantContext";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

const BUSINESS_TYPES = [
  "Main Enterprise",
  "Retail & Apparel",
  "Wholesale & Distribution",
  "Technology Subsidiary",
  "Supply Chain & Logistics",
  "Production Plant",
];

const STATUS_BADGE_MAP: Record<TVendorStatus, string> = {
  ACTIVE:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40",
  PENDING:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40",
  SUSPENDED:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/40",
  INACTIVE:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
};

export default function VendorList() {
  const dispatch = useAppDispatch();
  const { data: meData } = useUserInfoQuery(undefined);
  const currentUserRole: string = meData?.data?.role || "";
  const isSuperAdmin = currentUserRole === "SUPER_ADMIN";

  const { data: vendorsRes, isLoading } = useGetAllVendorsQuery(
    { limit: "100" },
    { skip: !isSuperAdmin }
  );
  const { data: usersRes } = useGetAllUserQuery(
    { limit: "100" },
    { skip: !isSuperAdmin }
  );

  const [createVendor, { isLoading: isCreating }] = useCreateVendorMutation();
  const [updateVendor, { isLoading: isUpdating }] = useUpdateVendorMutation();
  const [updateVendorStatus] = useUpdateVendorStatusMutation();
  const [deleteVendor] = useDeleteVendorMutation();

  const vendors: IVendorItem[] = useMemo(() => {
    const raw = vendorsRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [vendorsRes]);

  const users: Array<{ _id: string; name: string; email: string; role: string }> =
    useMemo(() => {
      const raw = usersRes?.data;
      return Array.isArray(raw) ? raw : [];
    }, [usersRes]);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<IVendorItem | null>(null);

  // Add / Edit form state
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [businessType, setBusinessType] = useState("Main Enterprise");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [tagline, setTagline] = useState("");
  const [commissionRate, setCommissionRate] = useState("0");

  // Owner assignment mode for Add Vendor
  const [ownerMode, setOwnerMode] = useState<"new" | "existing">("new");
  const [selectedOwnerId, setSelectedOwnerId] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [createDefaultBranch, setCreateDefaultBranch] = useState(true);
  const [defaultBranchName, setDefaultBranchName] = useState("");
  const [defaultBranchCode, setDefaultBranchCode] = useState("MAIN-001");

  const filteredVendors = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return vendors.filter((v) => {
      const matchSearch =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.email.toLowerCase().includes(q) ||
        v.phone.toLowerCase().includes(q) ||
        (v.owner?.name && v.owner.name.toLowerCase().includes(q)) ||
        (v.owner?.email && v.owner.email.toLowerCase().includes(q));
      const matchStatus = statusFilter === "all" || v.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [vendors, searchQuery, statusFilter]);

  const counts = useMemo(() => {
    return {
      total: vendors.length,
      active: vendors.filter((v) => v.status === "ACTIVE").length,
      suspended: vendors.filter((v) => v.status === "SUSPENDED").length,
    };
  }, [vendors]);

  const resetForm = () => {
    setName("");
    setShortName("");
    setBusinessType("Main Enterprise");
    setEmail("");
    setPhone("");
    setAddress("");
    setTagline("");
    setCommissionRate("0");
    setOwnerMode("new");
    setSelectedOwnerId("");
    setOwnerName("");
    setOwnerEmail("");
    setOwnerPassword("");
    setOwnerPhone("");
    setCreateDefaultBranch(true);
    setDefaultBranchName("");
    setDefaultBranchCode("MAIN-001");
  };

  const openAddModal = () => {
    resetForm();
    setIsAddModalOpen(true);
  };

  const openEditModal = (v: IVendorItem) => {
    setSelectedVendor(v);
    setName(v.name);
    setShortName(v.shortName || "");
    setBusinessType(v.businessType || "Main Enterprise");
    setEmail(v.email);
    setPhone(v.phone);
    setAddress(v.address || "");
    setTagline(v.tagline || "");
    setCommissionRate(String(v.commissionRate ?? 0));
    setActiveMenuId(null);
    setIsEditModalOpen(true);
  };

  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim()) {
      toast.error("Company name, email, and phone are required.");
      return;
    }

    if (ownerMode === "existing" && !selectedOwnerId) {
      toast.error("Please select an existing owner user.");
      return;
    }

    if (
      ownerMode === "new" &&
      (!ownerName.trim() || !ownerEmail.trim() || ownerPassword.length < 6)
    ) {
      toast.error(
        "Owner name, email, and password (min 6 chars) are required to create a vendor account."
      );
      return;
    }

    try {
      await createVendor({
        name: name.trim(),
        shortName: shortName.trim() || undefined,
        businessType,
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim() || undefined,
        tagline: tagline.trim() || undefined,
        commissionRate: Number(commissionRate) || 0,
        createDefaultBranch,
        defaultBranchName: defaultBranchName.trim() || undefined,
        defaultBranchCode: defaultBranchCode.trim() || "MAIN-001",
        ...(ownerMode === "existing"
          ? { owner: selectedOwnerId }
          : {
              ownerName: ownerName.trim(),
              ownerEmail: ownerEmail.trim(),
              ownerPassword,
              ownerPhone: ownerPhone.trim() || undefined,
            }),
      }).unwrap();

      toast.success(`Vendor "${name.trim()}" created successfully!`);
      setIsAddModalOpen(false);
      resetForm();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to create vendor."));
    }
  };

  const handleUpdateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVendor) return;

    try {
      await updateVendor({
        vendorId: selectedVendor._id,
        vendorInfo: {
          name: name.trim(),
          shortName: shortName.trim() || undefined,
          businessType,
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim() || undefined,
          tagline: tagline.trim() || undefined,
          commissionRate: Number(commissionRate) || 0,
        },
      }).unwrap();
      toast.success("Vendor updated successfully!");
      setIsEditModalOpen(false);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update vendor."));
    }
  };

  const handleStatusChange = async (v: IVendorItem, status: TVendorStatus) => {
    setActiveMenuId(null);
    try {
      await updateVendorStatus({ vendorId: v._id, status }).unwrap();
      toast.success(`Vendor "${v.name}" status changed to ${status}`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update vendor status."));
    }
  };

  const handleDeleteVendor = async (v: IVendorItem) => {
    setActiveMenuId(null);
    if (!window.confirm(`Delete company/vendor "${v.name}" and deactivate its branches?`)) {
      return;
    }
    try {
      await deleteVendor(v._id).unwrap();
      toast.success(`Vendor "${v.name}" deleted`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete vendor."));
    }
  };

  const handleSwitchWorkspace = (v: IVendorItem) => {
    setActiveTenant({ vendorId: v._id, vendorName: v.name });
    dispatch(baseApi.util.invalidateTags(["PRODUCT", "CATEGORY", "BRANCH", "USER"]));
    toast.success(`Switched active workspace to ${v.name}`);
  };

  if (!isSuperAdmin) {
    return (
      <div className="p-8 bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-800 rounded-md text-center">
        <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
          Super Admin Access Only
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Only a Super Admin can create and manage platform vendors/companies.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-[#0c6760]/10 text-[#0c6760] dark:bg-[#0c6760]/20">
              <Store className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
              Vendors & Companies
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            Super Admin controls onboarding new companies/vendors and assigning their owner accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0c6760] hover:bg-[#09544e] rounded-lg transition-all shadow-sm active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Vendor</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-md bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
              Total Vendors
            </p>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
              {counts.total}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-md bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
              Active Vendors
            </p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {counts.active}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-md bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
              Suspended
            </p>
            <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
              {counts.suspended}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-800 rounded-md shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company, owner name, email, phone..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-gray-50/60 dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-[#0c6760]/30"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-200 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-[#14161f]/50 text-xs font-semibold text-gray-600 dark:text-gray-400">
                <th className="py-3.5 px-4 w-14">SL</th>
                <th className="py-3.5 px-4 min-w-[200px]">Company / Vendor</th>
                <th className="py-3.5 px-4 min-w-[180px]">Vendor Owner</th>
                <th className="py-3.5 px-4 min-w-[180px]">Contact</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-gray-400 text-xs">
                    Loading vendors...
                  </td>
                </tr>
              ) : filteredVendors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-500 dark:text-gray-400">
                    <Store className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                    <p className="text-sm font-medium">No vendors found</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Click "+ Add New Vendor" to register a company and vendor owner account.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredVendors.map((v, idx) => (
                  <tr
                    key={v._id}
                    className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 text-xs text-gray-500 font-medium">
                      {String(idx + 1).padStart(2, "0")}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-gray-900 dark:text-gray-100">{v.name}</p>
                      <p className="text-[11px] font-mono text-gray-400">{v.slug}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <p className="font-semibold text-gray-800 dark:text-gray-200">
                        {v.owner?.name || "N/A"}
                      </p>
                      <p className="text-gray-400">{v.owner?.email || ""}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600 dark:text-gray-300 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3 h-3 text-gray-400" />
                        <span>{v.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-gray-400" />
                        <span className="font-mono">{v.phone}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600 dark:text-gray-300">
                      {v.businessType || "Enterprise"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${
                          STATUS_BADGE_MAP[v.status] || STATUS_BADGE_MAP.ACTIVE
                        }`}
                      >
                        {v.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5 relative">
                        <button
                          type="button"
                          onClick={() => handleSwitchWorkspace(v)}
                          className="px-2.5 py-1 text-xs font-medium rounded-md border border-teal-200 dark:border-teal-800/50 text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/30 cursor-pointer"
                        >
                          Switch
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setActiveMenuId(activeMenuId === v._id ? null : v._id)
                          }
                          className="p-1.5 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {activeMenuId === v._id && (
                          <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-1 z-30 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedVendor(v);
                                setActiveMenuId(null);
                                setIsViewModalOpen(true);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 text-left font-medium"
                            >
                              <Eye className="w-3.5 h-3.5 text-blue-500" />
                              <span>View Details</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(v)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 text-left font-medium"
                            >
                              <Edit2 className="w-3.5 h-3.5 text-emerald-500" />
                              <span>Edit Vendor</span>
                            </button>
                            {v.status !== "ACTIVE" ? (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(v, "ACTIVE")}
                                className="w-full flex items-center gap-2 px-3 py-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-left font-medium"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Activate Vendor</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(v, "SUSPENDED")}
                                className="w-full flex items-center gap-2 px-3 py-2 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-left font-medium"
                              >
                                <ShieldAlert className="w-3.5 h-3.5" />
                                <span>Suspend Vendor</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteVendor(v)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 text-left font-medium border-t border-gray-100 dark:border-gray-800"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete Vendor</span>
                            </button>
                          </div>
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

      {/* ADD NEW VENDOR MODAL (SUPER ADMIN ONLY) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-2xl rounded-md shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-md bg-[#0c6760]/10 text-[#0c6760]">
                  <Store className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                    Add New Vendor / Company
                  </h2>
                  <p className="text-[11px] text-gray-500">
                    Super Admin onboarding: creates company, owner account & main branch
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateVendor} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Company / Vendor Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Falcon Apparel Ltd"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Short Name
                  </label>
                  <input
                    type="text"
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value)}
                    placeholder="e.g. Falcon"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Business Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@falcon.com"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Business Phone <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+8801711000000"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Business Type
                  </label>
                  <select
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100"
                  >
                    {BUSINESS_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Headquarters Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Gulshan-2, Dhaka 1212"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Commission (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={commissionRate}
                    onChange={(e) => setCommissionRate(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100"
                  />
                </div>
              </div>

              {/* Owner Account Assignment */}
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Vendor Owner Account
                  </span>
                  <div className="inline-flex rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden text-xs">
                    <button
                      type="button"
                      onClick={() => setOwnerMode("new")}
                      className={`px-3 py-1 flex items-center gap-1 font-medium cursor-pointer ${
                        ownerMode === "new"
                          ? "bg-[#0c6760] text-white"
                          : "bg-white dark:bg-[#181b24] text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Create Owner Login
                    </button>
                    <button
                      type="button"
                      onClick={() => setOwnerMode("existing")}
                      className={`px-3 py-1 flex items-center gap-1 font-medium cursor-pointer ${
                        ownerMode === "existing"
                          ? "bg-[#0c6760] text-white"
                          : "bg-white dark:bg-[#181b24] text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Existing User
                    </button>
                  </div>
                </div>

                {ownerMode === "new" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Owner Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="e.g. Tariq Mahmud"
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Owner Login Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        value={ownerEmail}
                        onChange={(e) => setOwnerEmail(e.target.value)}
                        placeholder="owner@falcon.com"
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Owner Password <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        value={ownerPassword}
                        onChange={(e) => setOwnerPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Owner Phone
                      </label>
                      <input
                        type="text"
                        value={ownerPhone}
                        onChange={(e) => setOwnerPhone(e.target.value)}
                        placeholder="Optional (+8801...)"
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-lg"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Select Existing User <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={selectedOwnerId}
                      onChange={(e) => setSelectedOwnerId(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-lg"
                    >
                      <option value="">-- Choose a registered user --</option>
                      {users.map((u) => (
                        <option key={u._id} value={u._id}>
                          {u.name} ({u.email}) — {u.role}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Default Main Branch */}
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 space-y-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-gray-800 dark:text-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createDefaultBranch}
                    onChange={(e) => setCreateDefaultBranch(e.target.checked)}
                    className="rounded border-gray-300 text-[#0c6760]"
                  />
                  <span>Auto-create approved Main Branch for this vendor</span>
                </label>

                {createDefaultBranch && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={defaultBranchName}
                      onChange={(e) => setDefaultBranchName(e.target.value)}
                      placeholder="Default Branch Name (optional)"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-lg"
                    />
                    <input
                      type="text"
                      value={defaultBranchCode}
                      onChange={(e) => setDefaultBranchCode(e.target.value)}
                      placeholder="Branch Code (e.g. MAIN-001)"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-lg"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#0c6760] hover:bg-[#09544e] rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {isCreating ? "Creating..." : "Create Vendor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT VENDOR MODAL */}
      {isEditModalOpen && selectedVendor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-lg rounded-md shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                Edit Vendor: {selectedVendor.name}
              </h2>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUpdateVendor} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Company Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Short Name</label>
                  <input
                    type="text"
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Phone</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#0c6760] hover:bg-[#09544e] rounded-lg"
                >
                  {isUpdating ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW VENDOR MODAL */}
      {isViewModalOpen && selectedVendor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-md rounded-md shadow-2xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                  {selectedVendor.name}
                </h3>
                <p className="text-xs text-gray-400">
                  {selectedVendor.businessType || "Enterprise"} • {selectedVendor.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsViewModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-xs text-gray-600 dark:text-gray-300">
              <p className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-gray-400" />
                Owner: {selectedVendor.owner?.name} ({selectedVendor.owner?.email})
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-gray-400" />
                {selectedVendor.email}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-gray-400" />
                {selectedVendor.phone}
              </p>
              {selectedVendor.address && (
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  {selectedVendor.address}
                </p>
              )}
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsViewModalOpen(false)}
                className="px-4 py-2 text-xs font-medium bg-[#0c6760] text-white rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
