import React, { useMemo, useState } from "react";
import {
  Building2,
  Download,
  Edit2,
  Filter,
  GitBranch,
  Mail,
  MapPin,
  MoreVertical,
  Phone,
  Plus,
  Printer,
  Search,
  ShoppingBag,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import { IBranchApiItem, useGetAllBranchesQuery } from "@/redux/features/branch/branch.api";
import {
  ICustomerItem,
  TCustomerSource,
  useCreateCustomerMutation,
  useDeleteCustomerMutation,
  useGetAllCustomersQuery,
  useGetCustomerOrdersQuery,
  useUpdateCustomerMutation,
} from "@/redux/features/customer/customer.api";
import { IVendorItem, useGetAllVendorsQuery } from "@/redux/features/vendor/vendor.api";
import { IApiError } from "@/types";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

const SOURCE_LABELS: Record<TCustomerSource, string> = {
  WEBSITE_ORDER: "Website Buyer",
  WEBSITE_SIGNUP: "Website Signup",
  GUEST_ORDER: "Guest Order",
  DASHBOARD_MANUAL: "Manual / CRM",
  POS: "POS Sale",
};

const SOURCE_BADGES: Record<TCustomerSource, string> = {
  WEBSITE_ORDER:
    "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/40",
  WEBSITE_SIGNUP:
    "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40",
  GUEST_ORDER:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40",
  DASHBOARD_MANUAL:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  POS:
    "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/40",
};

export default function CustomerList() {
  const { currentUser, isSuperAdmin, isVendorOwner, vendorId: myVendorId, can } =
    usePermissions();
  const canCreate = isSuperAdmin || isVendorOwner || can("Sales & POS Orders", "create");
  const canEdit = isSuperAdmin || isVendorOwner || can("Sales & POS Orders", "edit");
  const canDelete = isSuperAdmin || isVendorOwner || can("Sales & POS Orders", "delete");
  const canExport = isSuperAdmin || isVendorOwner || can("Sales & POS Orders", "export");

  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [vendorFilter, setVendorFilter] = useState("all");
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [activeActionId, setActiveActionId] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const { data: customersRes, isLoading } = useGetAllCustomersQuery(
    {
      limit: "200",
      ...(isSuperAdmin && vendorFilter !== "all" ? { vendor: vendorFilter } : {}),
    },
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

  const [createCustomer, { isLoading: isCreating }] = useCreateCustomerMutation();
  const [updateCustomer, { isLoading: isUpdating }] = useUpdateCustomerMutation();
  const [deleteCustomer, { isLoading: isDeleting }] = useDeleteCustomerMutation();

  const customers: ICustomerItem[] = useMemo(() => {
    const raw = customersRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [customersRes]);

  const branches: IBranchApiItem[] = useMemo(() => {
    const raw = branchesRes?.data;
    return Array.isArray(raw) ? raw.filter((b: IBranchApiItem) => b.status === "Active") : [];
  }, [branchesRes]);

  const vendors: IVendorItem[] = useMemo(() => {
    const raw = vendorsRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [vendorsRes]);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<ICustomerItem | null>(null);
  const [ordersModalCustomer, setOrdersModalCustomer] = useState<ICustomerItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ICustomerItem | null>(null);

  const { data: customerOrdersRes, isLoading: isLoadingOrders } =
    useGetCustomerOrdersQuery(ordersModalCustomer?._id || "", {
      skip: !ordersModalCustomer?._id,
    });

  const customerOrders = useMemo(() => {
    const raw = customerOrdersRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [customerOrdersRes]);

  // Form state
  const [formVendorId, setFormVendorId] = useState("");
  const [formBranchId, setFormBranchId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerCity, setCustomerCity] = useState("");
  const [customerCountry, setCustomerCountry] = useState("Bangladesh");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerSource, setCustomerSource] = useState<TCustomerSource>("DASHBOARD_MANUAL");
  const [customerStatus, setCustomerStatus] = useState<"Active" | "Inactive">("Active");
  const [customerNotes, setCustomerNotes] = useState("");

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return customers.filter((c) => {
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.customerCode.toLowerCase().includes(q) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.phone && c.phone.toLowerCase().includes(q)) ||
        (c.city && c.city.toLowerCase().includes(q));
      if (!matchSearch) return false;
      if (sourceFilter !== "all" && c.source !== sourceFilter) return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      return true;
    });
  }, [customers, searchQuery, sourceFilter, statusFilter]);

  const totalItems = filteredCustomers.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCustomers.slice(start, start + pageSize);
  }, [filteredCustomers, currentPage, pageSize]);

  const stats = useMemo(() => {
    return {
      total: customers.length,
      buyers: customers.filter((c) => c.totalOrders > 0).length,
      signups: customers.filter((c) => c.user || c.source === "WEBSITE_SIGNUP").length,
      revenue: customers.reduce((sum, c) => sum + (c.totalSpent || 0), 0),
    };
  }, [customers]);

  const handleOpenAddModal = () => {
    setEditingCustomer(null);
    setFormVendorId(myVendorId || vendors[0]?._id || "");
    setFormBranchId("");
    setCustomerName("");
    setCustomerEmail("");
    setCustomerPhone("");
    setCustomerCity("");
    setCustomerCountry("Bangladesh");
    setCustomerAddress("");
    setCustomerSource("DASHBOARD_MANUAL");
    setCustomerStatus("Active");
    setCustomerNotes("");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (c: ICustomerItem) => {
    setEditingCustomer(c);
    setFormVendorId(
      typeof c.vendor === "object" ? c.vendor?._id || "" : c.vendor || ""
    );
    setFormBranchId(
      typeof c.branch === "object" ? c.branch?._id || "" : c.branch || ""
    );
    setCustomerName(c.name);
    setCustomerEmail(c.email || "");
    setCustomerPhone(c.phone || "");
    setCustomerCity(c.city || "");
    setCustomerCountry(c.country || "Bangladesh");
    setCustomerAddress(c.address || "");
    setCustomerSource(c.source);
    setCustomerStatus(c.status);
    setCustomerNotes(c.notes || "");
    setActiveActionId(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      toast.error("Customer name is required.");
      return;
    }

    try {
      if (editingCustomer) {
        await updateCustomer({
          customerId: editingCustomer._id,
          customerInfo: {
            branch: formBranchId || undefined,
            name: customerName.trim(),
            email: customerEmail.trim(),
            phone: customerPhone.trim(),
            city: customerCity.trim() || undefined,
            country: customerCountry.trim() || "Bangladesh",
            address: customerAddress.trim() || undefined,
            status: customerStatus,
            notes: customerNotes.trim() || undefined,
          },
        }).unwrap();
        toast.success(`Customer "${customerName.trim()}" updated!`);
      } else {
        await createCustomer({
          ...(isSuperAdmin && formVendorId ? { vendor: formVendorId } : {}),
          ...(formBranchId ? { branch: formBranchId } : {}),
          name: customerName.trim(),
          email: customerEmail.trim() || undefined,
          phone: customerPhone.trim() || undefined,
          city: customerCity.trim() || undefined,
          country: customerCountry.trim() || "Bangladesh",
          address: customerAddress.trim() || undefined,
          source: customerSource,
          status: customerStatus,
          notes: customerNotes.trim() || undefined,
        }).unwrap();
        toast.success(`Customer "${customerName.trim()}" added!`);
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save customer."));
    }
  };

  const handleToggleStatus = async (c: ICustomerItem) => {
    setActiveActionId(null);
    const nextStatus = c.status === "Active" ? "Inactive" : "Active";
    try {
      await updateCustomer({
        customerId: c._id,
        customerInfo: { status: nextStatus },
      }).unwrap();
      toast.success(`Customer "${c.name}" set to ${nextStatus}`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update customer status."));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCustomer(deleteTarget._id).unwrap();
      toast.success(`Customer "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete customer."));
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "Code",
      "Name",
      "Email",
      "Phone",
      "Source",
      "Orders",
      "Total Spent",
      "City",
      "Status",
    ];
    const rows = filteredCustomers.map((c) => [
      c.customerCode,
      `"${c.name.replace(/"/g, '""')}"`,
      c.email || "",
      `"${c.phone || ""}"`,
      SOURCE_LABELS[c.source] || c.source,
      String(c.totalOrders || 0),
      String(c.totalSpent || 0),
      `"${c.city || ""}"`,
      c.status,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Vendor_Customers_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Customers exported to CSV!");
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
            Customers & Buyers
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Automatically syncs website signups, storefront product buyers, guest checkouts, and manual CRM customers per vendor & branch.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canExport && (
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181a24] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181a24] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#0c6760] hover:bg-[#09544e] text-white shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Customer</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-md bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Total Customers</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {stats.total}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-md bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Product Buyers</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {stats.buyers}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-md bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Registered Accounts</p>
            <p className="text-2xl font-bold text-sky-600 dark:text-sky-400 mt-1">
              {stats.signups}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-600 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-md bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Customer Revenue</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              ৳{stats.revenue.toLocaleString()}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-800 rounded-md shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search name, code, email, phone, city..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>

          <div className="flex items-center gap-2">
            {isSuperAdmin && (
              <select
                value={vendorFilter}
                onChange={(e) => {
                  setVendorFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 text-xs font-medium bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="all">All Vendors</option>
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
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                showFilterBar || sourceFilter !== "all" || statusFilter !== "all"
                  ? "bg-[#0c6760]/10 border-[#0c6760] text-[#0c6760]"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filter</span>
            </button>
          </div>
        </div>

        {showFilterBar && (
          <div className="p-4 bg-slate-50/70 dark:bg-[#12141c] border-b border-slate-100 dark:border-slate-800 flex flex-wrap gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Acquisition Source
              </label>
              <select
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
              >
                <option value="all">All Sources</option>
                <option value="WEBSITE_ORDER">Website Buyer</option>
                <option value="WEBSITE_SIGNUP">Website Signup</option>
                <option value="GUEST_ORDER">Guest Order</option>
                <option value="POS">POS Sale</option>
                <option value="DASHBOARD_MANUAL">Manual / CRM</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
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
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Source</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Location / Branch</th>
                <th className="py-3.5 px-4">Orders & Spend</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-400">
                    Loading customers...
                  </td>
                </tr>
              ) : paginatedCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 text-sm">
                    No customers found for this vendor.
                  </td>
                </tr>
              ) : (
                paginatedCustomers.map((c) => {
                  const vendorName =
                    typeof c.vendor === "object" ? c.vendor?.name : undefined;
                  const branchName =
                    typeof c.branch === "object" ? c.branch?.branchName : undefined;

                  return (
                    <tr
                      key={c._id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#0c6760] text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitials(c.name)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">
                              {c.name}
                            </p>
                            <p className="text-[11px] font-mono text-slate-400">
                              {c.customerCode}
                            </p>
                            {isSuperAdmin && vendorName && (
                              <p className="text-[11px] text-teal-600 dark:text-teal-400">
                                {vendorName}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
                            SOURCE_BADGES[c.source] || SOURCE_BADGES.DASHBOARD_MANUAL
                          }`}
                        >
                          {SOURCE_LABELS[c.source] || c.source}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                        {c.email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span>{c.email}</span>
                          </div>
                        )}
                        {c.phone && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span className="font-mono">{c.phone}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        <div className="flex items-start gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                          <span>
                            {c.city ? `${c.city}, ` : ""}
                            {c.country || "Bangladesh"}
                          </span>
                        </div>
                        {branchName && (
                          <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <GitBranch className="w-3 h-3" />
                            {branchName}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {c.totalOrders || 0} Orders
                        </p>
                        <p className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          ৳{(c.totalSpent || 0).toLocaleString()}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${
                            c.status === "Active"
                              ? "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40"
                              : "bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/40"
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5 relative">
                          <button
                            type="button"
                            onClick={() => setOrdersModalCustomer(c)}
                            className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            Orders
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveActionId(activeActionId === c._id ? null : c._id)
                            }
                            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {activeActionId === c._id && (
                            <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl py-1 z-30 text-xs">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveActionId(null);
                                  setOrdersModalCustomer(c);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                              >
                                <ShoppingBag className="w-3.5 h-3.5 text-teal-500" />
                                <span>Order History</span>
                              </button>
                              {canEdit && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditModal(c)}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                                  >
                                    <Edit2 className="w-3.5 h-3.5 text-blue-500" />
                                    <span>Edit Customer</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleStatus(c)}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                                  >
                                    <UserCheck className="w-3.5 h-3.5 text-amber-500" />
                                    <span>
                                      {c.status === "Active" ? "Set Inactive" : "Set Active"}
                                    </span>
                                  </button>
                                </>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveActionId(null);
                                    setDeleteTarget(c);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-left border-t border-slate-100 dark:border-slate-800"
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Showing{" "}
            <strong>{totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1}</strong> to{" "}
            <strong>{Math.min(currentPage * pageSize, totalItems)}</strong> of{" "}
            <strong>{totalItems}</strong> customers
          </div>
          <div className="flex items-center gap-2">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              Prev
            </button>
            <span>
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* ADD / EDIT CUSTOMER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-lg rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingCustomer ? `Edit Customer: ${editingCustomer.name}` : "Add Customer"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {isSuperAdmin && !editingCustomer && (
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Company / Vendor <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={formVendorId}
                    onChange={(e) => setFormVendorId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="">-- Select Vendor --</option>
                    {vendors.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Customer Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Branch</label>
                  <select
                    value={formBranchId}
                    onChange={(e) => setFormBranchId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="">Company Global</option>
                    {branches.map((br) => (
                      <option key={br._id} value={br._id}>
                        {br.branchName} ({br.branchCode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Email</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Phone</label>
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">City / District</label>
                  <input
                    type="text"
                    value={customerCity}
                    onChange={(e) => setCustomerCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Country</label>
                  <input
                    type="text"
                    value={customerCountry}
                    onChange={(e) => setCustomerCountry(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Address</label>
                <input
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {!editingCustomer && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Source</label>
                    <select
                      value={customerSource}
                      onChange={(e) => setCustomerSource(e.target.value as TCustomerSource)}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      <option value="DASHBOARD_MANUAL">Manual / CRM</option>
                      <option value="POS">POS Sale</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={customerStatus}
                    onChange={(e) =>
                      setCustomerStatus(e.target.value as "Active" | "Inactive")
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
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
                  {isCreating || isUpdating ? "Saving..." : "Save Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMER ORDER HISTORY MODAL */}
      {ordersModalCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-2xl rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Orders: {ordersModalCustomer.name}
                </h3>
                <p className="text-xs text-slate-400">
                  {ordersModalCustomer.email || ordersModalCustomer.phone} •{" "}
                  {ordersModalCustomer.totalOrders} orders • ৳
                  {(ordersModalCustomer.totalSpent || 0).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOrdersModalCustomer(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-3">
              {isLoadingOrders ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  Loading customer orders...
                </p>
              ) : customerOrders.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  No orders recorded for this customer yet.
                </p>
              ) : (
                customerOrders.map(
                  (ord: {
                    _id: string;
                    orderNumber: string;
                    totalAmount: number;
                    status: string;
                    paymentStatus: string;
                    createdAt?: string;
                  }) => (
                    <div
                      key={ord._id}
                      className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white font-mono">
                          {ord.orderNumber}
                        </p>
                        <p className="text-slate-400 mt-0.5">
                          {ord.createdAt
                            ? new Date(ord.createdAt).toLocaleDateString()
                            : ""}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-emerald-600">
                          ৳{(ord.totalAmount || 0).toLocaleString()}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {ord.status} • {ord.paymentStatus}
                        </p>
                      </div>
                    </div>
                  )
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-sm rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Delete Customer
            </h3>
            <p className="text-xs text-slate-500">
              Remove <strong>{deleteTarget.name}</strong> from your customer list?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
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
