import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Edit2,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Mail,
  MapPin,
  MoreVertical,
  Phone,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Trash2,
  User,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useUserInfoQuery } from "@/redux/features/auth/auth.api";
import {
  IBranchApiItem,
  TBranchStatus,
  useApproveBranchMutation,
  useCreateBranchMutation,
  useDeleteBranchMutation,
  useGetAllBranchesQuery,
  useUpdateBranchMutation,
} from "@/redux/features/branch/branch.api";
import { IVendorItem, useGetAllVendorsQuery } from "@/redux/features/vendor/vendor.api";
import { IApiError } from "@/types";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

const STATUS_BADGES: Record<TBranchStatus, string> = {
  Pending:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40",
  Active:
    "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40",
  Inactive:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
  Rejected:
    "bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/40",
};

export default function BranchList() {
  const { data: meData } = useUserInfoQuery(undefined);
  const currentUser = meData?.data;
  const userRole: string = currentUser?.role || "";
  const isSuperAdmin = userRole === "SUPER_ADMIN";
  const isVendor = userRole === "VENDOR";
  const canCreateBranch = isSuperAdmin || isVendor;

  // Search and filter
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [vendorFilter, setVendorFilter] = useState<string>("all");
  const [showFilterBar, setShowFilterBar] = useState(false);

  // API queries
  const { data: branchesRes, isLoading } = useGetAllBranchesQuery(
    {
      limit: "200",
      ...(isSuperAdmin && vendorFilter !== "all" ? { vendor: vendorFilter } : {}),
    },
    { skip: !currentUser?.email }
  );

  const { data: vendorsRes } = useGetAllVendorsQuery(
    { limit: "100" },
    { skip: !isSuperAdmin }
  );

  const [createBranch, { isLoading: isCreating }] = useCreateBranchMutation();
  const [updateBranch, { isLoading: isUpdating }] = useUpdateBranchMutation();
  const [approveBranch, { isLoading: isApproving }] = useApproveBranchMutation();
  const [deleteBranch] = useDeleteBranchMutation();

  const branches: IBranchApiItem[] = useMemo(() => {
    const raw = branchesRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [branchesRes]);

  const vendors: IVendorItem[] = useMemo(() => {
    const raw = vendorsRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [vendorsRes]);

  // Dropdowns & Action Menu
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [activeActionId, setActiveActionId] = useState<string | null>(null);

  // Pagination
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<IBranchApiItem | null>(null);

  // Form states
  const [formVendorId, setFormVendorId] = useState("");
  const [formBranchName, setFormBranchName] = useState("");
  const [formBranchCode, setFormBranchCode] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formManagerName, setFormManagerName] = useState("");
  const [formStatus, setFormStatus] = useState<TBranchStatus>("Active");
  const [rejectionReason, setRejectionReason] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setIsExportOpen(false);
      }
      if (
        activeActionId &&
        !(e.target as HTMLElement).closest(".action-menu-container")
      ) {
        setActiveActionId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [activeActionId]);

  const counts = useMemo(() => {
    return {
      all: branches.length,
      pending: branches.filter((b) => b.status === "Pending").length,
      active: branches.filter((b) => b.status === "Active").length,
      inactive: branches.filter((b) => b.status === "Inactive").length,
      rejected: branches.filter((b) => b.status === "Rejected").length,
    };
  }, [branches]);

  const filteredBranches = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return branches.filter((b) => {
      const vendorName = typeof b.vendor === "object" ? b.vendor?.name || "" : "";
      const matchSearch =
        !q ||
        b.branchName.toLowerCase().includes(q) ||
        b.branchCode.toLowerCase().includes(q) ||
        (b.phone && b.phone.toLowerCase().includes(q)) ||
        (b.email && b.email.toLowerCase().includes(q)) ||
        (b.address && b.address.toLowerCase().includes(q)) ||
        (b.managerName && b.managerName.toLowerCase().includes(q)) ||
        vendorName.toLowerCase().includes(q);

      const matchStatus = statusFilter === "all" || b.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [branches, searchQuery, statusFilter]);

  const totalItems = filteredBranches.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedBranches = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBranches.slice(start, start + pageSize);
  }, [filteredBranches, currentPage, pageSize]);

  const getVendorName = (b: IBranchApiItem) => {
    if (typeof b.vendor === "object" && b.vendor?.name) return b.vendor.name;
    return "Main Company";
  };

  // Open Add Modal
  const handleOpenAddModal = () => {
    const nextNum = branches.length + 1;
    const nextCode = `BR-${String(nextNum).padStart(3, "0")}`;

    setFormVendorId(
      isSuperAdmin
        ? vendorFilter !== "all"
          ? vendorFilter
          : vendors[0]?._id || ""
        : typeof currentUser?.vendor === "string"
        ? currentUser.vendor
        : currentUser?.vendor?._id || ""
    );
    setFormBranchName("");
    setFormBranchCode(nextCode);
    setFormPhone("");
    setFormEmail("");
    setFormAddress("");
    setFormManagerName("");
    setFormStatus(isSuperAdmin ? "Active" : "Pending");
    setFormErrors({});
    setIsAddModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (b: IBranchApiItem) => {
    setSelectedBranch(b);
    setFormBranchName(b.branchName);
    setFormBranchCode(b.branchCode);
    setFormPhone(b.phone || "");
    setFormEmail(b.email || "");
    setFormAddress(b.address || "");
    setFormManagerName(b.managerName || "");
    setFormStatus(b.status);
    setFormErrors({});
    setActiveActionId(null);
    setIsEditModalOpen(true);
  };

  const handleOpenViewModal = (b: IBranchApiItem) => {
    setSelectedBranch(b);
    setActiveActionId(null);
    setIsViewModalOpen(true);
  };

  const handleOpenDeleteModal = (b: IBranchApiItem) => {
    setSelectedBranch(b);
    setActiveActionId(null);
    setIsDeleteModalOpen(true);
  };

  const handleApproveBranch = async (b: IBranchApiItem) => {
    setActiveActionId(null);
    try {
      await approveBranch({ branchId: b._id, status: "Active" }).unwrap();
      toast.success(`Branch "${b.branchName}" approved and activated!`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to approve branch."));
    }
  };

  const handleOpenRejectModal = (b: IBranchApiItem) => {
    setSelectedBranch(b);
    setRejectionReason("");
    setActiveActionId(null);
    setIsRejectModalOpen(true);
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranch) return;
    try {
      await approveBranch({
        branchId: selectedBranch._id,
        status: "Rejected",
        rejectionReason: rejectionReason.trim() || "Rejected by Super Admin",
      }).unwrap();
      toast.success(`Branch request "${selectedBranch.branchName}" rejected`);
      setIsRejectModalOpen(false);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to reject branch."));
    }
  };

  const handleToggleStatus = async (b: IBranchApiItem) => {
    setActiveActionId(null);
    if (b.status === "Pending" || b.status === "Rejected") {
      toast.error("Only Super Admin can approve a pending or rejected branch.");
      return;
    }
    const nextStatus = b.status === "Active" ? "Inactive" : "Active";
    try {
      await updateBranch({
        branchId: b._id,
        branchInfo: { status: nextStatus },
      }).unwrap();
      toast.success(`Branch "${b.branchName}" is now ${nextStatus}`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update branch status."));
    }
  };

  // Save Add
  const handleSaveAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (isSuperAdmin && !formVendorId) {
      errors.vendor = "Please select a company/vendor";
    }
    if (!formBranchName.trim()) errors.branchName = "Branch name is required";
    if (!formBranchCode.trim()) errors.branchCode = "Branch code is required";
    if (!formPhone.trim()) errors.phone = "Phone number is required";
    if (formEmail.trim() && !/\S+@\S+\.\S+/.test(formEmail.trim())) {
      errors.email = "Please enter a valid email address";
    }
    if (!formAddress.trim()) errors.address = "Address is required";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      await createBranch({
        ...(isSuperAdmin ? { vendor: formVendorId } : {}),
        branchName: formBranchName.trim(),
        branchCode: formBranchCode.trim().toUpperCase(),
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        address: formAddress.trim(),
        managerName: formManagerName.trim() || undefined,
        ...(isSuperAdmin ? { status: formStatus } : {}),
      }).unwrap();

      toast.success(
        isSuperAdmin
          ? "New branch created successfully!"
          : "Branch request submitted! Waiting for Super Admin approval."
      );
      setIsAddModalOpen(false);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to create branch."));
    }
  };

  // Save Edit
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranch) return;

    const errors: Record<string, string> = {};
    if (!formBranchName.trim()) errors.branchName = "Branch name is required";
    if (!formPhone.trim()) errors.phone = "Phone number is required";
    if (formEmail.trim() && !/\S+@\S+\.\S+/.test(formEmail.trim())) {
      errors.email = "Please enter a valid email address";
    }
    if (!formAddress.trim()) errors.address = "Address is required";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      await updateBranch({
        branchId: selectedBranch._id,
        branchInfo: {
          branchName: formBranchName.trim(),
          branchCode: formBranchCode.trim().toUpperCase(),
          phone: formPhone.trim(),
          email: formEmail.trim() || undefined,
          address: formAddress.trim(),
          managerName: formManagerName.trim() || undefined,
          ...(isSuperAdmin ? { status: formStatus } : {}),
        },
      }).unwrap();

      toast.success("Branch details updated successfully!");
      setIsEditModalOpen(false);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update branch."));
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!selectedBranch) return;
    try {
      await deleteBranch(selectedBranch._id).unwrap();
      toast.success(`Branch "${selectedBranch.branchName}" removed`);
      setIsDeleteModalOpen(false);
      setSelectedBranch(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete branch."));
    }
  };

  // Export handlers
  const handleExportCSV = () => {
    const headers = [
      "SL No",
      "Company/Vendor",
      "Branch Code",
      "Branch Name",
      "Phone",
      "Email",
      "Address",
      "Manager",
      "Status",
    ];
    const rows = filteredBranches.map((b, i) => [
      String(i + 1),
      `"${getVendorName(b).replace(/"/g, '""')}"`,
      b.branchCode,
      `"${b.branchName.replace(/"/g, '""')}"`,
      `"${b.phone || ""}"`,
      b.email || "",
      `"${(b.address || "").replace(/"/g, '""')}"`,
      `"${(b.managerName || "N/A").replace(/"/g, '""')}"`,
      b.status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `branches_list_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setIsExportOpen(false);
    toast.success("Branches list exported to CSV");
  };

  const handlePrint = () => {
    setIsExportOpen(false);
    window.print();
  };

  return (
    <div className="mx-auto min-h-screen space-y-5">
      {/* Header matching ERP styling */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-[#0c6760]/10 text-[#0c6760] dark:bg-[#0c6760]/20">
              <Building2 className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
              Branches
            </h1>
            {counts.pending > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                <Clock className="w-3 h-3" />
                {counts.pending} Pending Approval
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            {isSuperAdmin
              ? "Review vendor branch requests, approve/reject branches, and manage company outlets."
              : "Manage your company branches and request new branches (approved by Super Admin)."}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <div className="relative" ref={exportRef}>
            <button
              type="button"
              onClick={() => setIsExportOpen(!isExportOpen)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/80 transition-colors shadow-sm"
            >
              <Download className="w-4 h-4 text-gray-500" />
              <span>Export</span>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 ml-0.5" />
            </button>

            {isExportOpen && (
              <div className="absolute right-0 mt-1 w-44 bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-1 z-30">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 text-left"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>Export as CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 text-left"
                >
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>Export as Excel</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 text-left border-t border-gray-100 dark:border-gray-800"
                >
                  <Printer className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                  <span>Print Document</span>
                </button>
              </div>
            )}
          </div>

          {canCreateBranch && (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0c6760] hover:bg-[#09544e] rounded-lg transition-all shadow-sm active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isSuperAdmin ? "Add New Branch" : "Request New Branch"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "all", label: "All Branches", count: counts.all },
          { key: "Pending", label: "Pending Approval", count: counts.pending },
          { key: "Active", label: "Active", count: counts.active },
          { key: "Inactive", label: "Inactive", count: counts.inactive },
          { key: "Rejected", label: "Rejected", count: counts.rejected },
        ].map((tab) => {
          const isActive = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatusFilter(tab.key);
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                isActive
                  ? "bg-[#0c6760] text-white border-[#0c6760]"
                  : "bg-white dark:bg-[#181b24] text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  isActive
                    ? "bg-white/20 text-white"
                    : tab.key === "Pending" && tab.count > 0
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Table Card Container */}
      <div className="bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-800 rounded-md shadow-sm overflow-hidden">
        {/* Filter / Search Bar */}
        <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by branch name, vendor, code, phone, email..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-gray-50/60 dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0c6760]/30 focus:border-[#0c6760] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {isSuperAdmin && (
              <select
                value={vendorFilter}
                onChange={(e) => {
                  setVendorFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 text-xs font-medium bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-200 focus:outline-none"
              >
                <option value="all">All Vendors / Companies</option>
                {vendors.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setShowFilterBar(!showFilterBar)}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors ${
                showFilterBar || statusFilter !== "all"
                  ? "bg-[#0c6760]/10 border-[#0c6760] text-[#0c6760] dark:bg-[#0c6760]/20 dark:border-[#0c6760]"
                  : "bg-white dark:bg-[#181b24] border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/80"
              }`}
            >
              <Filter className="w-4 h-4" />
              <span>Filter</span>
              <ChevronDown className="w-3.5 h-3.5 ml-0.5 text-gray-400" />
            </button>
          </div>
        </div>

        {/* Collapsible Filter Bar */}
        {showFilterBar && (
          <div className="p-4 bg-gray-50/70 dark:bg-[#14161f] border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-4">
            <div className="w-full sm:w-64">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Branch Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-1.5 text-xs bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-md text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-[#0c6760]"
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending Approval</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            {(statusFilter !== "all" || vendorFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setVendorFilter("all");
                  setCurrentPage(1);
                }}
                className="text-xs text-[#0c6760] hover:underline self-end pb-2 font-medium"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-[#14161f]/50 text-xs font-semibold text-gray-600 dark:text-gray-400">
                <th className="py-3.5 px-4 font-semibold w-14">SL</th>
                <th className="py-3.5 px-4 font-semibold min-w-[200px]">Branch Name</th>
                {isSuperAdmin && (
                  <th className="py-3.5 px-4 font-semibold min-w-[150px]">Company / Vendor</th>
                )}
                <th className="py-3.5 px-4 font-semibold min-w-[140px]">Phone</th>
                <th className="py-3.5 px-4 font-semibold min-w-[170px]">Email</th>
                <th className="py-3.5 px-4 font-semibold min-w-[200px]">Address</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 text-sm">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={isSuperAdmin ? 8 : 7}
                    className="py-12 text-center text-gray-400 text-xs"
                  >
                    Loading branches...
                  </td>
                </tr>
              ) : paginatedBranches.length === 0 ? (
                <tr>
                  <td
                    colSpan={isSuperAdmin ? 8 : 7}
                    className="py-12 text-center text-gray-500 dark:text-gray-400"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Building2 className="w-8 h-8 text-gray-300 dark:text-gray-600" />
                      <p className="text-sm font-medium">No branches found</p>
                      <p className="text-xs text-gray-400">
                        Try adjusting your filter or request a new branch.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedBranches.map((b, idx) => (
                  <tr
                    key={b._id}
                    className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition-colors group"
                  >
                    <td className="py-4 px-4 font-medium text-gray-500 dark:text-gray-400 text-xs sm:text-sm">
                      {String((currentPage - 1) * pageSize + idx + 1).padStart(2, "0")}
                    </td>

                    <td className="py-4 px-4">
                      <div>
                        <span className="font-bold text-gray-900 dark:text-gray-100 block">
                          {b.branchName}
                        </span>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className="text-[11px] font-mono text-gray-400">
                            {b.branchCode}
                          </span>
                          {b.managerName && (
                            <span className="text-[11px] text-gray-400 flex items-center gap-1">
                              • <User className="w-3 h-3 text-gray-400 inline" />{" "}
                              {b.managerName}
                            </span>
                          )}
                        </div>
                        {b.status === "Rejected" && b.rejectionReason && (
                          <p className="text-[11px] text-rose-500 mt-1">
                            Reason: {b.rejectionReason}
                          </p>
                        )}
                      </div>
                    </td>

                    {isSuperAdmin && (
                      <td className="py-4 px-4 text-xs font-semibold text-gray-700 dark:text-gray-200">
                        {getVendorName(b)}
                      </td>
                    )}

                    <td className="py-4 px-4 text-gray-700 dark:text-gray-300 text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span className="font-mono">{b.phone || "N/A"}</span>
                      </div>
                    </td>

                    <td className="py-4 px-4 text-gray-700 dark:text-gray-300 text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span className="truncate max-w-[170px]">{b.email || "N/A"}</span>
                      </div>
                    </td>

                    <td className="py-4 px-4 text-gray-600 dark:text-gray-400 text-xs sm:text-sm">
                      <div className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 mt-0.5 flex-shrink-0" />
                        <span className="line-clamp-2 leading-relaxed">
                          {b.address || "N/A"}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium border ${
                          STATUS_BADGES[b.status] || STATUS_BADGES.Pending
                        }`}
                      >
                        {b.status === "Pending" && <Clock className="w-3 h-3" />}
                        {b.status === "Pending" ? "Pending Approval" : b.status}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5 action-menu-container relative">
                        {isSuperAdmin && b.status === "Pending" && (
                          <>
                            <button
                              type="button"
                              disabled={isApproving}
                              onClick={() => handleApproveBranch(b)}
                              title="Approve Branch"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              disabled={isApproving}
                              onClick={() => handleOpenRejectModal(b)}
                              title="Reject Branch"
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-800/50 dark:text-rose-400 dark:hover:bg-rose-950/30 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setActiveActionId(activeActionId === b._id ? null : b._id)
                          }
                          className="p-1.5 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {activeActionId === b._id && (
                          <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-1 z-30 text-xs">
                            <button
                              type="button"
                              onClick={() => handleOpenViewModal(b)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 text-left font-medium"
                            >
                              <Eye className="w-3.5 h-3.5 text-blue-500" />
                              <span>View Details</span>
                            </button>

                            {isSuperAdmin && b.status === "Pending" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApproveBranch(b)}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-left font-semibold"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Approve Branch</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenRejectModal(b)}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-left font-medium"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Reject Request</span>
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(b)}
                              className="w-full flex items-center gap-2 px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 text-left font-medium"
                            >
                              <Edit2 className="w-3.5 h-3.5 text-emerald-500" />
                              <span>Edit Branch</span>
                            </button>

                            {(b.status === "Active" || b.status === "Inactive") && (
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(b)}
                                className="w-full flex items-center gap-2 px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 text-left font-medium"
                              >
                                {b.status === "Active" ? (
                                  <>
                                    <ToggleLeft className="w-3.5 h-3.5 text-rose-500" />
                                    <span>Set Inactive</span>
                                  </>
                                ) : (
                                  <>
                                    <ToggleRight className="w-3.5 h-3.5 text-emerald-500" />
                                    <span>Set Active</span>
                                  </>
                                )}
                              </button>
                            )}

                            {(isSuperAdmin || isVendor) && (
                              <button
                                type="button"
                                onClick={() => handleOpenDeleteModal(b)}
                                className="w-full flex items-center gap-2 px-3 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-left font-medium border-t border-gray-100 dark:border-gray-800"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            )}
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

        {/* Footer / Pagination */}
        <div className="p-4 border-t border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500 dark:text-gray-400">
          <div>
            Showing{" "}
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{" "}
            to{" "}
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {Math.min(currentPage * pageSize, totalItems)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {totalItems}
            </span>{" "}
            entries
          </div>

          <div className="flex items-center gap-2">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 bg-white dark:bg-[#181b24] border border-gray-200 dark:border-gray-700 rounded-md text-gray-800 dark:text-gray-200 focus:outline-none"
            >
              <option value={5}>5 per page</option>
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
            </select>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                className="px-2.5 py-1 rounded border border-gray-200 dark:border-gray-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                Previous
              </button>
              <span className="px-2 font-medium">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                className="px-2.5 py-1 rounded border border-gray-200 dark:border-gray-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ADD / REQUEST NEW BRANCH MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-lg rounded-md shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-md bg-[#0c6760]/10 text-[#0c6760]">
                  <Building2 className="w-5 h-5" />
                </span>
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                  {isSuperAdmin ? "Add New Branch" : "Request New Branch"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdd} className="p-6 space-y-4">
              {!isSuperAdmin && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                  <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Branch requests submitted by vendors start as{" "}
                    <strong>Pending Approval</strong> and require Super Admin approval before activation.
                  </span>
                </div>
              )}

              {isSuperAdmin && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Company / Vendor <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formVendorId}
                    onChange={(e) => setFormVendorId(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  >
                    <option value="">-- Select Vendor --</option>
                    {vendors.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                  {formErrors.vendor && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.vendor}</p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Branch Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formBranchName}
                    onChange={(e) => setFormBranchName(e.target.value)}
                    placeholder="e.g. Banani Flagship Outlet"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                  {formErrors.branchName && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.branchName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Branch Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formBranchCode}
                    onChange={(e) => setFormBranchCode(e.target.value)}
                    placeholder="BR-007"
                    className="w-full px-3.5 py-2 text-sm bg-gray-50/50 dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Phone <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="+880 1711-XXXXXX"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                  {formErrors.phone && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="branch@company.com"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                  {formErrors.email && (
                    <p className="text-xs text-red-500 mt-1">{formErrors.email}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  placeholder="Full branch address"
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                />
                {formErrors.address && (
                  <p className="text-xs text-red-500 mt-1">{formErrors.address}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Manager Name
                  </label>
                  <input
                    type="text"
                    value={formManagerName}
                    onChange={(e) => setFormManagerName(e.target.value)}
                    placeholder="Optional manager name"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                {isSuperAdmin && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                      Initial Status
                    </label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as TBranchStatus)}
                      className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                    >
                      <option value="Active">Active (Approved)</option>
                      <option value="Pending">Pending</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#0c6760] hover:bg-[#09544e] rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {isCreating
                    ? "Submitting..."
                    : isSuperAdmin
                    ? "Create Branch"
                    : "Submit Branch Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT BRANCH MODAL */}
      {isEditModalOpen && selectedBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-lg rounded-md shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                Edit Branch: {selectedBranch.branchName}
              </h2>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Branch Name</label>
                  <input
                    type="text"
                    value={formBranchName}
                    onChange={(e) => setFormBranchName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Branch Code</label>
                  <input
                    type="text"
                    value={formBranchCode}
                    onChange={(e) => setFormBranchCode(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Phone</label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Email</label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Address</label>
                <input
                  type="text"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Manager Name</label>
                  <input
                    type="text"
                    value={formManagerName}
                    onChange={(e) => setFormManagerName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>
                {isSuperAdmin && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Status</label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as TBranchStatus)}
                      className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                    >
                      <option value="Active">Active</option>
                      <option value="Pending">Pending</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                )}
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

      {/* REJECT BRANCH MODAL (SUPER ADMIN) */}
      {isRejectModalOpen && selectedBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-md rounded-md shadow-2xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                Reject Branch Request
              </h3>
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-gray-500">
              Branch: <strong>{selectedBranch.branchName}</strong> ({getVendorName(selectedBranch)})
            </p>
            <form onSubmit={handleConfirmReject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Rejection Reason (optional)
                </label>
                <textarea
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Provide feedback to the vendor..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-gray-200 dark:border-gray-700 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRejectModalOpen(false)}
                  className="px-4 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isApproving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                >
                  {isApproving ? "Rejecting..." : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW BRANCH MODAL */}
      {isViewModalOpen && selectedBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-md rounded-md shadow-2xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                  {selectedBranch.branchName}
                </h3>
                <p className="text-xs text-gray-400 font-mono">
                  {selectedBranch.branchCode} • {getVendorName(selectedBranch)}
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
              <p>
                Status: <strong>{selectedBranch.status}</strong> (Approval:{" "}
                <strong>{selectedBranch.approvalStatus || "Pending"}</strong>)
              </p>
              {selectedBranch.requestedBy && (
                <p>
                  Requested By: {selectedBranch.requestedBy.name} (
                  {selectedBranch.requestedBy.email})
                </p>
              )}
              {selectedBranch.approvedBy && (
                <p className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  Reviewed By: {selectedBranch.approvedBy.name}
                </p>
              )}
              {selectedBranch.rejectionReason && (
                <p className="text-rose-500">Reason: {selectedBranch.rejectionReason}</p>
              )}
              <p>Phone: {selectedBranch.phone || "N/A"}</p>
              <p>Email: {selectedBranch.email || "N/A"}</p>
              <p>Address: {selectedBranch.address || "N/A"}</p>
              <p>Manager: {selectedBranch.managerName || "N/A"}</p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {isSuperAdmin && selectedBranch.status === "Pending" && (
                <button
                  type="button"
                  onClick={() => {
                    handleApproveBranch(selectedBranch);
                    setIsViewModalOpen(false);
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-lg"
                >
                  Approve Branch
                </button>
              )}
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

      {/* DELETE MODAL */}
      {isDeleteModalOpen && selectedBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-sm rounded-md shadow-2xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
              Delete Branch
            </h3>
            <p className="text-xs text-gray-500">
              Are you sure you want to remove{" "}
              <strong>{selectedBranch.branchName}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-xs border border-gray-200 dark:border-gray-700 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
