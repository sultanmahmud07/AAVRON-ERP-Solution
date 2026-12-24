import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  Building2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit2,
  Filter,
  ImagePlus,
  Mail,
  MapPin,
  MoreVertical,
  Phone,
  Plus,
  Printer,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import { IBranchApiItem, useGetAllBranchesQuery } from "@/redux/features/branch/branch.api";
import {
  ISupplierApiItem,
  useCreateSupplierMutation,
  useGetAllSuppliersQuery,
  useRemoveSupplierMutation,
  useUpdateSupplierMutation,
} from "@/redux/features/supplier/supplier.api";
import { IVendorItem, useGetAllVendorsQuery } from "@/redux/features/vendor/vendor.api";
import { IApiError } from "@/types";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

const COUNTRIES = [
  "Bangladesh",
  "USA",
  "Germany",
  "Japan",
  "China",
  "United Kingdom",
  "India",
  "Turkey",
  "Canada",
  "Australia",
];

export default function SupplierList() {
  const { currentUser, isSuperAdmin, isVendorOwner, vendorId: myVendorId, can } =
    usePermissions();
  const canCreate = isSuperAdmin || isVendorOwner || can("Purchase & Suppliers", "create");
  const canEdit = isSuperAdmin || isVendorOwner || can("Purchase & Suppliers", "edit");
  const canDelete = isSuperAdmin || isVendorOwner || can("Purchase & Suppliers", "delete");
  const canExport = isSuperAdmin || isVendorOwner || can("Purchase & Suppliers", "export");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [vendorFilter, setVendorFilter] = useState("all");
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [sortBy, setSortBy] = useState<"default" | "name-asc" | "name-desc" | "country-asc">(
    "default"
  );
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [activeActionId, setActiveActionId] = useState<string | null>(null);

  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const { data: suppliersRes, isLoading } = useGetAllSuppliersQuery(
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

  const [createSupplier, { isLoading: isCreating }] = useCreateSupplierMutation();
  const [updateSupplier, { isLoading: isUpdating }] = useUpdateSupplierMutation();
  const [removeSupplier, { isLoading: isDeleting }] = useRemoveSupplierMutation();

  const suppliers: ISupplierApiItem[] = useMemo(() => {
    const raw = (suppliersRes as { data?: ISupplierApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [suppliersRes]);

  const branches: IBranchApiItem[] = useMemo(() => {
    const raw = (branchesRes as { data?: IBranchApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw.filter((b) => b.status === "Active") : [];
  }, [branchesRes]);

  const vendors: IVendorItem[] = useMemo(() => {
    const raw = (vendorsRes as { data?: IVendorItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [vendorsRes]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<ISupplierApiItem | null>(null);
  const [formVendorId, setFormVendorId] = useState("");
  const [formBranchId, setFormBranchId] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [supplierEmail, setSupplierEmail] = useState("");
  const [supplierPhone, setSupplierPhone] = useState("");
  const [supplierCountry, setSupplierCountry] = useState("Bangladesh");
  const [supplierCity, setSupplierCity] = useState("");
  const [supplierAddress, setSupplierAddress] = useState("");
  const [supplierStatus, setSupplierStatus] = useState<"Active" | "Inactive">("Active");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [deleteTarget, setDeleteTarget] = useState<ISupplierApiItem | null>(null);

  const resetForm = () => {
    setEditingSupplier(null);
    setFormVendorId(myVendorId || vendors[0]?._id || "");
    setFormBranchId("");
    setSupplierName("");
    setCompanyName("");
    setSupplierEmail("");
    setSupplierPhone("");
    setSupplierCountry("Bangladesh");
    setSupplierCity("");
    setSupplierAddress("");
    setSupplierStatus("Active");
    setLogoFile(null);
    setLogoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleOpenAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (sup: ISupplierApiItem) => {
    setEditingSupplier(sup);
    setFormVendorId(typeof sup.vendor === "object" ? sup.vendor?._id || "" : sup.vendor || "");
    setFormBranchId(typeof sup.branch === "object" ? sup.branch?._id || "" : sup.branch || "");
    setSupplierName(sup.name);
    setCompanyName(sup.companyName || "");
    setSupplierEmail(sup.email || "");
    setSupplierPhone(sup.phone || "");
    setSupplierCountry(sup.country || "Bangladesh");
    setSupplierCity(sup.city || "");
    setSupplierAddress(sup.address || "");
    setSupplierStatus(sup.status || "Active");
    setLogoFile(null);
    setLogoPreview(sup.logo || null);
    setActiveActionId(null);
    setIsModalOpen(true);
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file for the supplier logo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Supplier logo size must be 5MB or less.");
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName.trim()) {
      toast.error("Supplier name is required.");
      return;
    }

    const payloadObj = {
      ...(isSuperAdmin && !editingSupplier && formVendorId ? { vendor: formVendorId } : {}),
      ...(formBranchId ? { branch: formBranchId } : {}),
      name: supplierName.trim(),
      ...(companyName.trim() ? { companyName: companyName.trim() } : {}),
      ...(supplierEmail.trim() ? { email: supplierEmail.trim() } : {}),
      ...(supplierPhone.trim() ? { phone: supplierPhone.trim() } : {}),
      country: supplierCountry,
      ...(supplierCity.trim() ? { city: supplierCity.trim() } : {}),
      ...(supplierAddress.trim() ? { address: supplierAddress.trim() } : {}),
      status: supplierStatus,
    };

    const formData = new FormData();
    formData.append("data", JSON.stringify(payloadObj));
    if (logoFile) {
      formData.append("file", logoFile);
    }

    try {
      if (editingSupplier) {
        await updateSupplier({
          supplierId: editingSupplier._id,
          supplierInfo: formData,
        }).unwrap();
        toast.success(`Supplier "${supplierName.trim()}" updated!`);
      } else {
        await createSupplier(formData).unwrap();
        toast.success(`Supplier "${supplierName.trim()}" created!`);
      }
      setIsModalOpen(false);
      resetForm();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save supplier."));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await removeSupplier(deleteTarget._id).unwrap();
      toast.success(`Supplier "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete supplier."));
    }
  };

  const processedSuppliers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = suppliers.filter((s) => {
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.supplierCode.toLowerCase().includes(q) ||
        (s.companyName && s.companyName.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.phone && s.phone.toLowerCase().includes(q));
      if (!matchSearch) return false;
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (countryFilter !== "all" && s.country !== countryFilter) return false;
      return true;
    });

    if (sortBy === "name-asc") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === "name-desc") list.sort((a, b) => b.name.localeCompare(a.name));
    else if (sortBy === "country-asc")
      list.sort((a, b) => (a.country || "").localeCompare(b.country || ""));
    return list;
  }, [suppliers, searchQuery, statusFilter, countryFilter, sortBy]);

  const totalItems = processedSuppliers.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedSuppliers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return processedSuppliers.slice(start, start + pageSize);
  }, [processedSuppliers, currentPage, pageSize]);

  const handleExportCSV = () => {
    const headers = ["Code", "Name", "Company", "Email", "Phone", "Country", "Status"];
    const rows = processedSuppliers.map((s) => [
      s.supplierCode,
      `"${s.name.replace(/"/g, '""')}"`,
      `"${(s.companyName || "").replace(/"/g, '""')}"`,
      s.email || "",
      `"${s.phone || ""}"`,
      s.country || "",
      s.status,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `nexora_suppliers_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Suppliers exported to CSV");
  };

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0c6760] dark:text-teal-400 tracking-tight">
            Suppliers
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage vendor/branch suppliers with logo uploads stored in Cloudinary (`erp/suppliers`).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canExport && (
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#0c6760] hover:bg-[#09544e] text-white shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Supplier</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md shadow-xs overflow-hidden">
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
              placeholder="Search supplier code, name, email, phone..."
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
                showFilterBar || statusFilter !== "all" || countryFilter !== "all"
                  ? "bg-[#0c6760]/10 border-[#0c6760] text-[#0c6760]"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filter</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setIsSortOpen(!isSortOpen)}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>Sort</span>
              </button>
              {isSortOpen && (
                <div className="absolute right-0 mt-1 w-40 bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl py-1 z-30 text-xs">
                  {[
                    { key: "default", label: "Latest First" },
                    { key: "name-asc", label: "Name (A-Z)" },
                    { key: "name-desc", label: "Name (Z-A)" },
                    { key: "country-asc", label: "Country (A-Z)" },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setSortBy(opt.key as typeof sortBy);
                        setIsSortOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {showFilterBar && (
          <div className="p-4 bg-slate-50/70 dark:bg-[#12141c] border-b border-slate-100 dark:border-slate-800 flex flex-wrap gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Country
              </label>
              <select
                value={countryFilter}
                onChange={(e) => {
                  setCountryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
              >
                <option value="all">All Countries</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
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
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 font-bold">
                <th className="py-3.5 px-4">Code</th>
                <th className="py-3.5 px-4">Supplier</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Location / Branch</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading suppliers...
                  </td>
                </tr>
              ) : paginatedSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No suppliers found. Click "+ Add Supplier" to create one.
                  </td>
                </tr>
              ) : (
                paginatedSuppliers.map((sup) => {
                  const branchName =
                    typeof sup.branch === "object" ? sup.branch?.branchName : undefined;
                  const vendorName =
                    typeof sup.vendor === "object" ? sup.vendor?.name : undefined;

                  return (
                    <tr
                      key={sup._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-500">
                        {sup.supplierCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {sup.logo ? (
                            <img
                              src={sup.logo}
                              alt={sup.name}
                              className="w-9 h-9 rounded object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                              <Truck className="w-4 h-4" />
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">
                              {sup.name}
                            </p>
                            {sup.companyName && (
                              <p className="text-[11px] text-slate-400">{sup.companyName}</p>
                            )}
                            {isSuperAdmin && vendorName && (
                              <p className="text-[11px] text-teal-600 flex items-center gap-1">
                                <Building2 className="w-3 h-3" />
                                {vendorName}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 space-y-0.5">
                        {sup.email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span>{sup.email}</span>
                          </div>
                        )}
                        {sup.phone && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span className="font-mono">{sup.phone}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {sup.city ? `${sup.city}, ` : ""}
                            {sup.country || "Bangladesh"}
                          </span>
                        </div>
                        {branchName && (
                          <p className="text-[11px] text-slate-400 mt-0.5">{branchName}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            sup.status === "Inactive"
                              ? "text-rose-500"
                              : "text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              sup.status === "Inactive" ? "bg-rose-500" : "bg-emerald-500"
                            }`}
                          />
                          <span>{sup.status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center relative">
                          {(canEdit || canDelete) && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveActionId(activeActionId === sup._id ? null : sup._id)
                                }
                                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                              {activeActionId === sup._id && (
                                <div className="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl py-1 z-30 text-xs">
                                  {canEdit && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditModal(sup)}
                                      className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                                    >
                                      <Edit2 className="w-3.5 h-3.5 text-emerald-500" />
                                      <span>Edit Supplier</span>
                                    </button>
                                  )}
                                  {canDelete && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveActionId(null);
                                        setDeleteTarget(sup);
                                      }}
                                      className="w-full flex items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-left border-t border-slate-100 dark:border-slate-800"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Delete</span>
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

        {/* Pagination */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Showing{" "}
            <strong>{totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1}</strong> to{" "}
            <strong>{Math.min(currentPage * pageSize, totalItems)}</strong> of{" "}
            <strong>{totalItems}</strong> suppliers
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
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span>
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ADD / EDIT SUPPLIER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-lg rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingSupplier ? `Edit Supplier: ${editingSupplier.name}` : "Add New Supplier"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
              {isSuperAdmin && !editingSupplier && (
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
                    Supplier Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="e.g. Apex Computers"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Company / Trade Name</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Optional company name"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              {/* Single Supplier Logo Upload -> Cloudinary erp/suppliers */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold">Supplier Logo</label>
                  <span className="text-[10px] text-slate-400">Cloudinary: erp/suppliers</span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  className="hidden"
                />
                {logoPreview ? (
                  <div className="rounded-md border border-slate-200 dark:border-slate-700 p-2.5 bg-slate-50 dark:bg-[#12141c] flex items-center gap-3">
                    <img
                      src={logoPreview}
                      alt="Supplier logo preview"
                      className="w-14 h-14 rounded object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">
                        {logoFile ? logoFile.name : "Current Supplier Logo"}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-[11px] font-semibold text-[#0c6760] hover:underline cursor-pointer"
                        >
                          Replace Logo
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLogoFile(null);
                            setLogoPreview(null);
                            if (fileInputRef.current) fileInputRef.current.value = "";
                          }}
                          className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-4 px-3 border border-dashed border-slate-300 dark:border-slate-700 rounded-md bg-slate-50/70 dark:bg-[#12141c] hover:border-[#0c6760] flex flex-col items-center justify-center gap-1 cursor-pointer"
                  >
                    <ImagePlus className="w-5 h-5 text-[#0c6760]" />
                    <span className="text-xs font-medium">Upload Supplier Logo</span>
                    <span className="text-[10px] text-slate-400">PNG, JPG, WEBP up to 5MB</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Email</label>
                  <input
                    type="email"
                    value={supplierEmail}
                    onChange={(e) => setSupplierEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Phone</label>
                  <input
                    type="text"
                    value={supplierPhone}
                    onChange={(e) => setSupplierPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Country</label>
                  <select
                    value={supplierCountry}
                    onChange={(e) => setSupplierCountry(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">City</label>
                  <input
                    type="text"
                    value={supplierCity}
                    onChange={(e) => setSupplierCity(e.target.value)}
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
                        {br.branchName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Address</label>
                  <input
                    type="text"
                    value={supplierAddress}
                    onChange={(e) => setSupplierAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <select
                    value={supplierStatus}
                    onChange={(e) =>
                      setSupplierStatus(e.target.value as "Active" | "Inactive")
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
                  {isCreating || isUpdating
                    ? "Saving..."
                    : editingSupplier
                    ? "Update Supplier"
                    : "Save Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-sm rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Delete Supplier
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Remove <strong>{deleteTarget.name}</strong> and its logo?
                </p>
              </div>
            </div>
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
