import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit2,
  ImagePlus,
  Plus,
  Printer,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import {
  IBrandApiItem,
  useCreateBrandMutation,
  useGetAllBrandsQuery,
  useRemoveBrandMutation,
  useUpdateBrandMutation,
} from "@/redux/features/brand/brand.api";
import { IVendorItem, useGetAllVendorsQuery } from "@/redux/features/vendor/vendor.api";
import { IApiError } from "@/types";
import { getActiveTenant, TENANT_CHANGED_EVENT } from "@/utils/tenantContext";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

export default function BrandList() {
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

  const { data: brandsRes, isLoading } = useGetAllBrandsQuery(
    { limit: "200" },
    { skip: !currentUser?.email }
  );
  const { data: vendorsRes } = useGetAllVendorsQuery(
    { limit: "100" },
    { skip: !isSuperAdmin }
  );

  const [createBrand, { isLoading: isCreating }] = useCreateBrandMutation();
  const [updateBrand, { isLoading: isUpdating }] = useUpdateBrandMutation();
  const [removeBrand, { isLoading: isDeleting }] = useRemoveBrandMutation();

  const brands: IBrandApiItem[] = useMemo(() => {
    const raw = (brandsRes as { data?: IBrandApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [brandsRes]);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<
    "default" | "name-asc" | "name-desc" | "products-desc" | "products-asc"
  >("default");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<IBrandApiItem | null>(null);
  const [brandName, setBrandName] = useState("");
  const [brandWebsite, setBrandWebsite] = useState("");
  const [brandDescription, setBrandDescription] = useState("");
  const [brandStatus, setBrandStatus] = useState<"Active" | "Inactive">("Active");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const vendors: IVendorItem[] = useMemo(() => {
    const raw = (vendorsRes as { data?: IVendorItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [vendorsRes]);

  useEffect(() => {
    if (!editingBrand) {
      setSelectedVendorId(
        (prev) => prev || tenantState.vendorId || myVendorId || vendors[0]?._id || ""
      );
    }
  }, [editingBrand, tenantState.vendorId, myVendorId, vendors]);

  const [deleteTarget, setDeleteTarget] = useState<IBrandApiItem | null>(null);

  const resetForm = () => {
    setEditingBrand(null);
    setBrandName("");
    setBrandWebsite("");
    setBrandDescription("");
    setBrandStatus("Active");
    setLogoFile(null);
    setLogoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleOpenAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (brand: IBrandApiItem) => {
    setEditingBrand(brand);
    setBrandName(brand.name);
    setBrandWebsite(brand.website || "");
    setBrandDescription(brand.description || "");
    setBrandStatus(brand.status || "Active");
    setLogoFile(null);
    setLogoPreview(brand.logo || null);
    setIsModalOpen(true);
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file for the brand logo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Brand logo size must be 5MB or less.");
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) {
      toast.error("Please enter a brand name.");
      return;
    }

    const payloadObj = {
      name: brandName.trim(),
      status: brandStatus,
      ...(brandWebsite.trim() ? { website: brandWebsite.trim() } : {}),
      ...(brandDescription.trim() ? { description: brandDescription.trim() } : {}),
      ...(!editingBrand && isSuperAdmin && (selectedVendorId || tenantState.vendorId)
        ? { vendor: selectedVendorId || tenantState.vendorId }
        : {}),
    };

    const formData = new FormData();
    formData.append("data", JSON.stringify(payloadObj));
    if (logoFile) {
      formData.append("file", logoFile);
    }

    try {
      if (editingBrand) {
        await updateBrand({
          brandId: editingBrand._id,
          brandInfo: formData,
        }).unwrap();
        toast.success(`Brand "${brandName.trim()}" updated successfully`);
      } else {
        await createBrand(formData).unwrap();
        toast.success(`Brand "${brandName.trim()}" created successfully`);
      }
      setIsModalOpen(false);
      resetForm();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save brand."));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await removeBrand(deleteTarget._id).unwrap();
      toast.success(`Brand "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete brand."));
    }
  };

  const handleExportExcel = () => {
    const csv = [
      ["Brand", "Slug", "No of Products", "Website", "Status"].join(","),
      ...brands.map((b) =>
        [
          `"${b.name.replace(/"/g, '""')}"`,
          b.slug,
          String(b.productCount || 0),
          `"${b.website || ""}"`,
          b.status,
        ].join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `nexora_brands_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Exported brands as CSV");
  };

  const processedBrands = useMemo(() => {
    let result = [...brands];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          (b.description && b.description.toLowerCase().includes(q))
      );
    }
    if (sortBy === "name-asc") result.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === "name-desc") result.sort((a, b) => b.name.localeCompare(a.name));
    else if (sortBy === "products-desc")
      result.sort((a, b) => (b.productCount || 0) - (a.productCount || 0));
    else if (sortBy === "products-asc")
      result.sort((a, b) => (a.productCount || 0) - (b.productCount || 0));
    return result;
  }, [brands, searchQuery, sortBy]);

  const totalItems = processedBrands.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedBrands = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return processedBrands.slice(start, start + pageSize);
  }, [processedBrands, currentPage, pageSize]);

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0c6760] dark:text-teal-400 tracking-tight">
            Brands
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage product brands per vendor/branch with single logo uploads stored in Cloudinary (`erp/brands`).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canExport && (
            <button
              type="button"
              onClick={handleExportExcel}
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
              className="flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#0c6760] hover:bg-[#09544e] text-white shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Brand</span>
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
              placeholder="Search brand name or description..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>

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
              <div className="absolute right-0 mt-1 w-44 bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl py-1 z-30 text-xs">
                {[
                  { key: "default", label: "Latest First" },
                  { key: "name-asc", label: "Name (A-Z)" },
                  { key: "name-desc", label: "Name (Z-A)" },
                  { key: "products-desc", label: "Most Products" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setSortBy(opt.key as typeof sortBy);
                      setIsSortOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 ${
                      sortBy === opt.key ? "font-bold text-[#0c6760]" : ""
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 font-bold">
                <th className="py-3.5 px-4 w-12 text-slate-400">#</th>
                <th className="py-3.5 px-4">Brand</th>
                <th className="py-3.5 px-4">Website / Description</th>
                <th className="py-3.5 px-4 text-center">No of Products</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading brands...
                  </td>
                </tr>
              ) : paginatedBrands.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No brands found. Click "+ Add Brand" to create one.
                  </td>
                </tr>
              ) : (
                paginatedBrands.map((brand, idx) => (
                  <tr
                    key={brand._id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 text-slate-400 font-medium">
                      {(currentPage - 1) * pageSize + idx + 1}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        {brand.logo ? (
                          <img
                            src={brand.logo}
                            alt={brand.name}
                            className="w-9 h-9 rounded object-cover border border-slate-200 dark:border-slate-700 shrink-0 bg-white"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                            <Tag className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">
                            {brand.name}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400">
                            {brand.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-[240px]">
                      {brand.website && (
                        <p className="text-[#0c6760] dark:text-teal-400 truncate">
                          {brand.website}
                        </p>
                      )}
                      <p className="text-slate-500 truncate">
                        {brand.description || "—"}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center justify-center px-3 py-0.5 rounded-full text-xs font-semibold bg-[#0c6760]/10 text-[#0c6760] dark:text-teal-400">
                        {brand.productCount || 0}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          brand.status === "Inactive"
                            ? "text-rose-500"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            brand.status === "Inactive" ? "bg-rose-500" : "bg-emerald-500"
                          }`}
                        />
                        <span>{brand.status}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(brand)}
                            className="w-8 h-8 rounded-full bg-[#0c6760]/10 hover:bg-[#0c6760]/20 text-[#0c6760] dark:text-teal-400 flex items-center justify-center cursor-pointer"
                            title="Edit brand"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(brand)}
                            className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-500 dark:bg-rose-950/30 flex items-center justify-center cursor-pointer"
                            title="Delete brand"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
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
            <strong>{totalItems}</strong> brands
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

      {/* ADD / EDIT BRAND MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-md rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingBrand ? `Edit Brand: ${editingBrand.name}` : "Add New Brand"}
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
              {!editingBrand && isSuperAdmin && !tenantState.vendorId && vendors.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Company / Vendor <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={selectedVendorId}
                    onChange={(e) => setSelectedVendorId(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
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

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Brand Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. Samsung / Apple / Nike"
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              {/* Single Logo Upload -> Cloudinary erp/brands */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold">Brand Logo</label>
                  <span className="text-[10px] text-slate-400">Cloudinary: erp/brands</span>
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
                      alt="Brand logo preview"
                      className="w-14 h-14 rounded object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium truncate">
                        {logoFile ? logoFile.name : "Current Brand Logo"}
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
                    <span className="text-xs font-medium">Upload Brand Logo</span>
                    <span className="text-[10px] text-slate-400">PNG, JPG, WEBP up to 5MB</span>
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Website</label>
                <input
                  type="text"
                  value={brandWebsite}
                  onChange={(e) => setBrandWebsite(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={brandDescription}
                  onChange={(e) => setBrandDescription(e.target.value)}
                  placeholder="Optional brand description..."
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select
                  value={brandStatus}
                  onChange={(e) => setBrandStatus(e.target.value as "Active" | "Inactive")}
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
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
                  {isCreating || isUpdating ? "Saving..." : editingBrand ? "Update Brand" : "Save Brand"}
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
                  Delete Brand
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Delete <strong>{deleteTarget.name}</strong> and its logo?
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
                onClick={confirmDelete}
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
