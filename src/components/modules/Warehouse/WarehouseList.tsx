import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Edit2,
  Filter,
  Loader2,
  MoreVertical,
  Plus,
  Printer,
  RotateCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import { IBranchApiItem, useGetAllBranchesQuery } from "@/redux/features/branch/branch.api";
import { useGetAllUserQuery } from "@/redux/features/user/user.api";
import { IVendorItem, useGetAllVendorsQuery } from "@/redux/features/vendor/vendor.api";
import {
  IWarehouseApiItem,
  useCreateWarehouseMutation,
  useGetAllWarehousesQuery,
  useRemoveWarehouseMutation,
  useUpdateWarehouseMutation,
} from "@/redux/features/warehouse/warehouse.api";
import { IApiError, IUser } from "@/types";
import { getActiveTenant, TENANT_CHANGED_EVENT } from "@/utils/tenantContext";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

const AVATAR_PALETTE = [
  "bg-teal-600",
  "bg-amber-600",
  "bg-purple-600",
  "bg-orange-600",
  "bg-blue-600",
  "bg-rose-600",
  "bg-cyan-600",
  "bg-indigo-600",
];

const getAvatarColor = (seed: string) => {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
};

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] || "")
    .slice(0, 2)
    .join("")
    .toUpperCase() || "WH";

const formatDateLabel = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

type DatePreset = "All Time" | "Last 7 Days" | "Last 30 Days" | "This Month" | "Last Quarter";

const getDateRangeParams = (preset: DatePreset): { startDate?: string; endDate?: string } => {
  if (preset === "All Time") return {};
  const now = new Date();
  const end = now.toISOString().slice(0, 10);
  const start = new Date(now);
  if (preset === "Last 7 Days") {
    start.setDate(now.getDate() - 7);
  } else if (preset === "Last 30 Days") {
    start.setDate(now.getDate() - 30);
  } else if (preset === "This Month") {
    start.setDate(1);
  } else if (preset === "Last Quarter") {
    start.setMonth(now.getMonth() - 3);
  }
  return { startDate: start.toISOString().slice(0, 10), endDate: end };
};

export default function WarehouseList() {
  const { currentUser, isSuperAdmin, isVendorOwner, vendorId: myVendorId, can } =
    usePermissions();
  const canCreate = isSuperAdmin || isVendorOwner || can("Product Management", "create");
  const canEdit = isSuperAdmin || isVendorOwner || can("Product Management", "edit");
  const canDelete = isSuperAdmin || isVendorOwner || can("Product Management", "delete");
  const canExport = isSuperAdmin || isVendorOwner || can("Product Management", "export");

  const [tenantState, setTenantState] = useState(() => getActiveTenant());
  useEffect(() => {
    const syncTenant = () => setTenantState(getActiveTenant());
    window.addEventListener(TENANT_CHANGED_EVENT, syncTenant);
    return () => window.removeEventListener(TENANT_CHANGED_EVENT, syncTenant);
  }, []);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [datePreset, setDatePreset] = useState<DatePreset>("All Time");
  const [statusFilter, setStatusFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");
  const [vendorFilter, setVendorFilter] = useState("all");
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [isDateOpen, setIsDateOpen] = useState(false);
  const [sortBy, setSortBy] = useState<
    "default" | "name-asc" | "name-desc" | "capacity-desc" | "capacity-asc" | "used-desc"
  >("default");

  // Dropdown & column visibility states
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState({
    id: true,
    contactPerson: true,
    phone: true,
    createdOn: true,
    capacity: true,
    used: true,
    status: true,
  });
  const [activeActionId, setActiveActionId] = useState<string | null>(null);

  // Pagination
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const dateParams = useMemo(() => getDateRangeParams(datePreset), [datePreset]);

  const {
    data: warehousesRes,
    isLoading,
    isFetching,
    refetch,
  } = useGetAllWarehousesQuery(
    {
      limit: "200",
      ...(isSuperAdmin && vendorFilter !== "all" ? { vendor: vendorFilter } : {}),
      ...dateParams,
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
  const { data: usersRes } = useGetAllUserQuery(
    { limit: "200" },
    { skip: !currentUser?.email }
  );

  const [createWarehouse, { isLoading: isCreating }] = useCreateWarehouseMutation();
  const [updateWarehouse, { isLoading: isUpdating }] = useUpdateWarehouseMutation();
  const [removeWarehouse, { isLoading: isDeleting }] = useRemoveWarehouseMutation();

  const warehouses: IWarehouseApiItem[] = useMemo(() => {
    const raw = (warehousesRes as { data?: IWarehouseApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [warehousesRes]);

  const branches: IBranchApiItem[] = useMemo(() => {
    const raw = (branchesRes as { data?: IBranchApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [branchesRes]);

  const vendors: IVendorItem[] = useMemo(() => {
    const raw = (vendorsRes as { data?: IVendorItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [vendorsRes]);

  const teamMembers: IUser[] = useMemo(() => {
    const raw = (usersRes as { data?: IUser[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [usersRes]);

  // Add / Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<IWarehouseApiItem | null>(null);
  const [warehouseName, setWarehouseName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [contactUserId, setContactUserId] = useState("");
  const [warehousePhone, setWarehousePhone] = useState("");
  const [warehouseEmail, setWarehouseEmail] = useState("");
  const [warehouseCity, setWarehouseCity] = useState("");
  const [warehouseAddress, setWarehouseAddress] = useState("");
  const [warehouseCapacity, setWarehouseCapacity] = useState("");
  const [warehouseUsed, setWarehouseUsed] = useState("0");
  const [warehouseStatus, setWarehouseStatus] = useState<"Active" | "Inactive">("Active");
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const [selectedBranchId, setSelectedBranchId] = useState("");

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<IWarehouseApiItem | null>(null);

  const actionMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setActiveActionId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const scopedBranches = useMemo(() => {
    const targetVendorId = selectedVendorId || tenantState.vendorId || myVendorId;
    if (!targetVendorId) return branches;
    return branches.filter((b) => {
      const bv = typeof b.vendor === "string" ? b.vendor : b.vendor?._id;
      return bv === targetVendorId;
    });
  }, [branches, selectedVendorId, tenantState.vendorId, myVendorId]);

  const handleOpenAddModal = () => {
    setEditingWarehouse(null);
    setWarehouseName("");
    setContactPerson("");
    setContactUserId("");
    setWarehousePhone("");
    setWarehouseEmail("");
    setWarehouseCity("");
    setWarehouseAddress("");
    setWarehouseCapacity("");
    setWarehouseUsed("0");
    setWarehouseStatus("Active");
    setSelectedVendorId(tenantState.vendorId || myVendorId || vendors[0]?._id || "");
    setSelectedBranchId(tenantState.branchId || "");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (w: IWarehouseApiItem) => {
    setEditingWarehouse(w);
    setWarehouseName(w.name);
    setContactPerson(w.contactPerson);
    const cuId = typeof w.contactUser === "string" ? w.contactUser : w.contactUser?._id || "";
    setContactUserId(cuId);
    setWarehousePhone(w.phone || "");
    setWarehouseEmail(w.email || "");
    setWarehouseCity(w.city || "");
    setWarehouseAddress(w.address || "");
    setWarehouseCapacity(String(w.capacity ?? 0));
    setWarehouseUsed(String(w.used ?? 0));
    setWarehouseStatus(w.status);
    const wVendor = typeof w.vendor === "string" ? w.vendor : w.vendor?._id || "";
    const wBranch = typeof w.branch === "string" ? w.branch : w.branch?._id || "";
    setSelectedVendorId(wVendor);
    setSelectedBranchId(wBranch);
    setActiveActionId(null);
    setIsModalOpen(true);
  };

  const handleContactUserSelect = (userId: string) => {
    setContactUserId(userId);
    if (!userId) return;
    const found = teamMembers.find((u) => u._id === userId);
    if (found) {
      setContactPerson(found.name);
      if (found.phone) setWarehousePhone(found.phone);
      if (found.email) setWarehouseEmail(found.email);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!warehouseName.trim()) {
      toast.error("Please enter warehouse name");
      return;
    }
    if (!contactPerson.trim()) {
      toast.error("Please enter or select a contact person");
      return;
    }

    const capacityNum = Math.max(0, Number(warehouseCapacity) || 0);
    const usedNum = Math.max(0, Number(warehouseUsed) || 0);

    const payload: Record<string, unknown> = {
      name: warehouseName.trim(),
      contactPerson: contactPerson.trim(),
      ...(contactUserId ? { contactUser: contactUserId } : editingWarehouse ? { contactUser: "" } : {}),
      phone: warehousePhone.trim(),
      email: warehouseEmail.trim(),
      city: warehouseCity.trim(),
      address: warehouseAddress.trim(),
      capacity: capacityNum,
      used: usedNum,
      status: warehouseStatus,
      ...(selectedBranchId ? { branch: selectedBranchId } : {}),
    };

    if (!editingWarehouse && isSuperAdmin && (selectedVendorId || tenantState.vendorId)) {
      payload.vendor = selectedVendorId || tenantState.vendorId;
    }

    try {
      if (editingWarehouse) {
        await updateWarehouse({
          warehouseId: editingWarehouse._id,
          warehouseInfo: payload,
        }).unwrap();
        toast.success(`Warehouse "${warehouseName.trim()}" updated successfully`);
      } else {
        await createWarehouse(payload).unwrap();
        toast.success(`Warehouse "${warehouseName.trim()}" created successfully`);
      }
      setIsModalOpen(false);
      setEditingWarehouse(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save warehouse."));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await removeWarehouse(deleteTarget._id).unwrap();
      toast.success(`Warehouse "${deleteTarget.name}" deleted successfully`);
      setDeleteTarget(null);
      setActiveActionId(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete warehouse."));
    }
  };

  const filteredWarehouses = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return warehouses
      .filter((w) => {
        const matchesQuery =
          !q ||
          w.name.toLowerCase().includes(q) ||
          w.warehouseCode.toLowerCase().includes(q) ||
          w.contactPerson.toLowerCase().includes(q) ||
          (w.phone || "").toLowerCase().includes(q) ||
          (w.city || "").toLowerCase().includes(q);

        const matchesStatus = statusFilter === "all" || w.status === statusFilter;
        const wBranchId = typeof w.branch === "string" ? w.branch : w.branch?._id || "";
        const matchesBranch = branchFilter === "all" || wBranchId === branchFilter;

        return matchesQuery && matchesStatus && matchesBranch;
      })
      .sort((a, b) => {
        if (sortBy === "name-asc") return a.name.localeCompare(b.name);
        if (sortBy === "name-desc") return b.name.localeCompare(a.name);
        if (sortBy === "capacity-desc") return b.capacity - a.capacity;
        if (sortBy === "capacity-asc") return a.capacity - b.capacity;
        if (sortBy === "used-desc") return b.used - a.used;
        return 0;
      });
  }, [warehouses, searchQuery, statusFilter, branchFilter, sortBy]);

  const totalItems = filteredWarehouses.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedWarehouses = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredWarehouses.slice(start, start + pageSize);
  }, [filteredWarehouses, safeCurrentPage, pageSize]);

  const handleExportCSV = () => {
    const headers = [
      "ID,Warehouse,Contact Person,Phone,Email,City,Created On,Capacity,Used,Status",
    ];
    const rows = filteredWarehouses.map(
      (w) =>
        `"${w.warehouseCode}","${w.name.replace(/"/g, '""')}","${w.contactPerson.replace(
          /"/g,
          '""'
        )}","${w.phone || ""}","${w.email || ""}","${w.city || ""}","${formatDateLabel(
          w.createdAt
        )}","${w.capacity}","${w.used}","${w.status}"`
    );
    const blob = new Blob([[...headers, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `warehouses_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setIsExportOpen(false);
    toast.success("Warehouses exported as CSV");
  };

  const visibleColCount =
    2 +
    (visibleColumns.id ? 1 : 0) +
    (visibleColumns.contactPerson ? 1 : 0) +
    (visibleColumns.phone ? 1 : 0) +
    (visibleColumns.createdOn ? 1 : 0) +
    (visibleColumns.capacity ? 1 : 0) +
    (visibleColumns.used ? 1 : 0) +
    (visibleColumns.status ? 1 : 0);

  return (
    <div className="w-full space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Warehouse
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage branch storage facilities, stock capacities, and warehouse contacts
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 shadow-2xs transition dark:bg-[#181b24] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>

          {canExport && (
            <div className="relative">
              <button
                onClick={() => setIsExportOpen(!isExportOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 shadow-2xs transition dark:bg-[#181b24] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" />
                Export
                <ChevronRight
                  className={`w-3.5 h-3.5 transform transition-transform ${
                    isExportOpen ? "rotate-90" : ""
                  }`}
                />
              </button>
              {isExportOpen && (
                <div className="absolute right-0 mt-1 w-36 bg-white dark:bg-[#181b24] rounded-md shadow-lg border border-slate-200 dark:border-slate-800 py-1 z-20">
                  <button
                    onClick={handleExportCSV}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                  >
                    Export as CSV
                  </button>
                  <button
                    onClick={() => {
                      window.print();
                      setIsExportOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                  >
                    Export as PDF
                  </button>
                </div>
              )}
            </div>
          )}

          {canCreate && (
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md shadow-2xs transition dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
            >
              <Plus className="w-4 h-4" />
              Add New
            </button>
          )}
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs overflow-hidden">
        {/* Table Top Controls Bar */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Left: Search & Date Filter */}
          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
            <div className="relative w-full sm:w-60">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search warehouse, ID, contact..."
                className="w-full pl-9 pr-4 py-1.5 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400/50"
              />
            </div>

            <div className="relative w-full sm:w-auto">
              <button
                onClick={() => setIsDateOpen(!isDateOpen)}
                className="w-full sm:w-auto flex items-center gap-2 px-3 py-1.5 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{datePreset}</span>
              </button>
              {isDateOpen && (
                <div className="absolute left-0 mt-1 w-48 bg-white dark:bg-[#181b24] rounded-md shadow-lg border border-slate-200 dark:border-slate-800 p-1.5 z-20 space-y-0.5 text-xs">
                  <div className="font-semibold text-slate-400 text-[10px] uppercase px-2 py-1">
                    Created Date
                  </div>
                  {(
                    ["All Time", "Last 7 Days", "Last 30 Days", "This Month", "Last Quarter"] as DatePreset[]
                  ).map((range) => (
                    <button
                      key={range}
                      onClick={() => {
                        setDatePreset(range);
                        setCurrentPage(1);
                        setIsDateOpen(false);
                      }}
                      className={`w-full text-left px-2 py-1.5 rounded transition ${
                        datePreset === range
                          ? "bg-teal-50 text-teal-700 font-medium dark:bg-teal-950/40 dark:text-teal-300"
                          : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                      }`}
                    >
                      {range}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Filter, Sort By, Columns, Refresh */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={() => setShowFilterBar(!showFilterBar)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border rounded-md transition ${
                showFilterBar
                  ? "bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-300"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-[#181b24] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              Filter
            </button>

            <div className="relative">
              <button
                onClick={() => setIsSortOpen(!isSortOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 dark:bg-[#181b24] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                Sort By
              </button>
              {isSortOpen && (
                <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-[#181b24] rounded-md shadow-lg border border-slate-200 dark:border-slate-800 py-1 z-20">
                  {[
                    { key: "default", label: "Newest First" },
                    { key: "name-asc", label: "Warehouse (A - Z)" },
                    { key: "name-desc", label: "Warehouse (Z - A)" },
                    { key: "capacity-desc", label: "Capacity (High to Low)" },
                    { key: "capacity-asc", label: "Capacity (Low to High)" },
                    { key: "used-desc", label: "Used Space (High to Low)" },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      onClick={() => {
                        setSortBy(opt.key as typeof sortBy);
                        setIsSortOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs ${
                        sortBy === opt.key
                          ? "text-indigo-600 font-medium bg-indigo-50/50 dark:bg-indigo-950/30"
                          : "text-slate-700 dark:text-slate-200"
                      } hover:bg-slate-50 dark:hover:bg-slate-800/70`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setIsColumnsOpen(!isColumnsOpen)}
                title="Toggle columns"
                className="p-1.5 text-slate-500 bg-white border border-slate-200 rounded-md hover:bg-slate-50 dark:bg-[#181b24] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Columns3 className="w-3.5 h-3.5" />
              </button>
              {isColumnsOpen && (
                <div className="absolute right-0 mt-1 w-44 bg-white dark:bg-[#181b24] rounded-md shadow-lg border border-slate-200 dark:border-slate-800 p-2 z-20 space-y-1 text-xs">
                  <div className="font-semibold text-slate-400 text-[10px] uppercase px-1.5 py-0.5">
                    Columns
                  </div>
                  {(
                    [
                      ["id", "Warehouse ID"],
                      ["contactPerson", "Contact Person"],
                      ["phone", "Phone"],
                      ["createdOn", "Created On"],
                      ["capacity", "Capacity"],
                      ["used", "Used"],
                      ["status", "Status"],
                    ] as const
                  ).map(([colKey, label]) => (
                    <label
                      key={colKey}
                      className="flex items-center gap-2 px-1.5 py-1 rounded hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer text-slate-700 dark:text-slate-200"
                    >
                      <input
                        type="checkbox"
                        checked={visibleColumns[colKey]}
                        onChange={(e) =>
                          setVisibleColumns((prev) => ({
                            ...prev,
                            [colKey]: e.target.checked,
                          }))
                        }
                        className="rounded border-slate-300"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
                setBranchFilter("all");
                setVendorFilter("all");
                setDatePreset("All Time");
                setSortBy("default");
                refetch();
                toast.success("Warehouse list refreshed");
              }}
              title="Refresh list"
              className="p-1.5 text-slate-500 bg-white border border-slate-200 rounded-md hover:bg-slate-50 dark:bg-[#181b24] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Collapsible Filter Bar */}
        {showFilterBar && (
          <div className="p-3 bg-slate-50/70 dark:bg-[#12141c]/50 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-2.5 py-1 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-700 dark:text-slate-200"
              >
                <option value="all">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {scopedBranches.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-slate-600 dark:text-slate-400 font-medium">Branch:</span>
                <select
                  value={branchFilter}
                  onChange={(e) => {
                    setBranchFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="px-2.5 py-1 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-700 dark:text-slate-200"
                >
                  <option value="all">All Branches</option>
                  {scopedBranches.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.branchName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {isSuperAdmin && vendors.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-slate-600 dark:text-slate-400 font-medium">Company:</span>
                <select
                  value={vendorFilter}
                  onChange={(e) => {
                    setVendorFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="px-2.5 py-1 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-700 dark:text-slate-200"
                >
                  <option value="all">All Companies</option>
                  {vendors.map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(statusFilter !== "all" || branchFilter !== "all" || vendorFilter !== "all") && (
              <button
                onClick={() => {
                  setStatusFilter("all");
                  setBranchFilter("all");
                  setVendorFilter("all");
                }}
                className="text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800/80 text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40">
                {visibleColumns.id && <th className="py-3 px-4 w-28">ID</th>}
                <th className="py-3 px-4">Warehouse</th>
                {visibleColumns.contactPerson && <th className="py-3 px-4">Contact Person</th>}
                {visibleColumns.phone && <th className="py-3 px-4">Phone</th>}
                {visibleColumns.createdOn && <th className="py-3 px-4">Created On</th>}
                {visibleColumns.capacity && <th className="py-3 px-4">Capacity</th>}
                {visibleColumns.used && <th className="py-3 px-4">Used</th>}
                {visibleColumns.status && <th className="py-3 px-4 w-24">Status</th>}
                <th className="py-3 px-4 w-20 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={visibleColCount} className="py-14 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
                    Loading warehouses...
                  </td>
                </tr>
              ) : paginatedWarehouses.length === 0 ? (
                <tr>
                  <td colSpan={visibleColCount} className="py-12 text-center text-slate-400">
                    No warehouses found. Try adjusting your search or add a new warehouse.
                  </td>
                </tr>
              ) : (
                paginatedWarehouses.map((wh) => {
                  const branchName =
                    typeof wh.branch === "object" && wh.branch ? wh.branch.branchName : undefined;
                  return (
                    <tr
                      key={wh._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {visibleColumns.id && (
                        <td className="py-3.5 px-4 font-normal text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {wh.warehouseCode}
                        </td>
                      )}

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">{wh.name}</div>
                        {(branchName || wh.city) && (
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Building2 className="w-3 h-3 shrink-0" />
                            <span>{[branchName, wh.city].filter(Boolean).join(" • ")}</span>
                          </div>
                        )}
                      </td>

                      {visibleColumns.contactPerson && (
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-7 h-7 rounded-full ${getAvatarColor(
                                wh.contactPerson
                              )} text-white text-[11px] font-bold flex items-center justify-center shrink-0 shadow-xs`}
                            >
                              {getInitials(wh.contactPerson)}
                            </div>
                            <span className="font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                              {wh.contactPerson}
                            </span>
                          </div>
                        </td>
                      )}

                      {visibleColumns.phone && (
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {wh.phone || "—"}
                        </td>
                      )}

                      {visibleColumns.createdOn && (
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {formatDateLabel(wh.createdAt)}
                        </td>
                      )}

                      {visibleColumns.capacity && (
                        <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-200">
                          {Number(wh.capacity || 0).toLocaleString()}
                        </td>
                      )}

                      {visibleColumns.used && (
                        <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-200">
                          {Number(wh.used || 0).toLocaleString()}
                        </td>
                      )}

                      {visibleColumns.status && (
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${
                              wh.status === "Active"
                                ? "bg-[#e8f8ee] text-[#16a34a] dark:bg-emerald-950/40 dark:text-emerald-400"
                                : "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
                            }`}
                          >
                            {wh.status}
                          </span>
                        </td>
                      )}

                      <td className="py-3.5 px-4 text-center">
                        <div
                          className="relative inline-block text-left"
                          ref={activeActionId === wh._id ? actionMenuRef : undefined}
                        >
                          <button
                            onClick={() =>
                              setActiveActionId(activeActionId === wh._id ? null : wh._id)
                            }
                            className="w-7 h-7 inline-flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300 transition"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>

                          {activeActionId === wh._id && (
                            <div className="absolute right-0 mt-1 w-28 bg-white dark:bg-[#181b24] rounded-md shadow-lg border border-slate-200 dark:border-slate-800 py-1 z-30">
                              {canEdit && (
                                <button
                                  onClick={() => handleOpenEditModal(wh)}
                                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-blue-500" />
                                  Edit
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  onClick={() => {
                                    setDeleteTarget(wh);
                                    setActiveActionId(null);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-red-500" />
                                  Delete
                                </button>
                              )}
                              {!canEdit && !canDelete && (
                                <div className="px-3 py-1.5 text-[11px] text-slate-400">
                                  No actions
                                </div>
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

        {/* Pagination Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>Showing</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value={5}>5 / Pages</option>
              <option value={10}>10 / Pages</option>
              <option value={20}>20 / Pages</option>
              <option value={50}>50 / Pages</option>
            </select>
            <span className="text-slate-400">({totalItems} total)</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safeCurrentPage === 1}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-slate-600 dark:text-slate-300 bg-white dark:bg-[#181b24]"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-7 h-7 rounded text-xs font-medium transition ${
                  safeCurrentPage === page
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold border-slate-900 dark:border-white"
                    : "border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 bg-white dark:bg-[#181b24]"
                }`}
              >
                {page}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safeCurrentPage === totalPages}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-slate-600 dark:text-slate-300 bg-white dark:bg-[#181b24]"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Warehouse Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-[#181b24] rounded-md max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-scale-up">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingWarehouse ? "Edit Warehouse" : "Add Warehouse"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs max-h-[82vh] overflow-y-auto">
              {/* Company / Branch selectors when applicable */}
              {!editingWarehouse && isSuperAdmin && !tenantState.vendorId && vendors.length > 0 && (
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-800 dark:text-slate-200">
                    Company / Vendor <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedVendorId}
                    onChange={(e) => {
                      setSelectedVendorId(e.target.value);
                      setSelectedBranchId("");
                    }}
                    required
                    className="w-full px-3 py-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none text-xs"
                  >
                    <option value="">Select company...</option>
                    {vendors.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {scopedBranches.length > 0 && (
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-800 dark:text-slate-200">
                    Branch (Optional)
                  </label>
                  <select
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none text-xs"
                  >
                    <option value="">Company-wide / All Branches</option>
                    {scopedBranches.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.branchName} ({b.branchCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Warehouse Name */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-0.5">
                  Warehouse <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={warehouseName}
                  onChange={(e) => setWarehouseName(e.target.value)}
                  placeholder="Enter warehouse name (e.g. Smart Stock Hub)"
                  className="w-full px-3 py-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-slate-400/50 text-xs"
                />
              </div>

              {/* Staff Quick Select + Contact Person + Phone */}
              {teamMembers.length > 0 && (
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-800 dark:text-slate-200">
                    Link Staff Member (Optional)
                  </label>
                  <select
                    value={contactUserId}
                    onChange={(e) => handleContactUserSelect(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none text-xs"
                  >
                    <option value="">Custom / Enter contact manually</option>
                    {teamMembers.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-0.5">
                    Contact Person <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    placeholder="e.g. Peter Crawford"
                    className="w-full px-3 py-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-slate-400/50 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-800 dark:text-slate-200">Phone</label>
                  <input
                    type="text"
                    value={warehousePhone}
                    onChange={(e) => setWarehousePhone(e.target.value)}
                    placeholder="+880 1XXX-XXXXXX"
                    className="w-full px-3 py-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-slate-400/50 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-800 dark:text-slate-200">Email</label>
                  <input
                    type="email"
                    value={warehouseEmail}
                    onChange={(e) => setWarehouseEmail(e.target.value)}
                    placeholder="warehouse@company.com"
                    className="w-full px-3 py-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-slate-400/50 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-800 dark:text-slate-200">City</label>
                  <input
                    type="text"
                    value={warehouseCity}
                    onChange={(e) => setWarehouseCity(e.target.value)}
                    placeholder="e.g. Dhaka"
                    className="w-full px-3 py-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-slate-400/50 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-800 dark:text-slate-200">Address</label>
                <input
                  type="text"
                  value={warehouseAddress}
                  onChange={(e) => setWarehouseAddress(e.target.value)}
                  placeholder="Street, zone, or depot address"
                  className="w-full px-3 py-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-slate-400/50 text-xs"
                />
              </div>

              {/* Capacity, Used & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-800 dark:text-slate-200">
                    Capacity
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={warehouseCapacity}
                    onChange={(e) => setWarehouseCapacity(e.target.value)}
                    placeholder="e.g. 300000"
                    className="w-full px-3 py-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-slate-400/50 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-800 dark:text-slate-200">Used</label>
                  <input
                    type="number"
                    min={0}
                    value={warehouseUsed}
                    onChange={(e) => setWarehouseUsed(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-slate-400/50 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-800 dark:text-slate-200">Status</label>
                  <select
                    value={warehouseStatus}
                    onChange={(e) => setWarehouseStatus(e.target.value as "Active" | "Inactive")}
                    className="w-full px-3 py-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-slate-400/50 text-xs"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 font-medium text-slate-700 bg-white border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:bg-[#181b24] dark:text-slate-200 dark:hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-4 py-2 font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-md shadow-2xs transition dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                >
                  {isCreating || isUpdating
                    ? "Saving..."
                    : editingWarehouse
                    ? "Update Warehouse"
                    : "Add Warehouse"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-[#181b24] rounded-md max-w-sm w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Delete Warehouse?
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  &ldquo;{deleteTarget.name}&rdquo;
                </span>
                ? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:bg-[#181b24] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={isDeleting}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-md transition shadow-2xs"
              >
                {isDeleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
