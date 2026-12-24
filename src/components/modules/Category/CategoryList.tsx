import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit2,
  ImagePlus,
  LayoutGrid,
  Package,
  Search,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import {
  ICategoryApiItem,
  ISubcategoryApiItem,
  useAddCategoryMutation,
  useCreateSubcategoryMutation,
  useGetAllCategoriesQuery,
  useGetAllSubcategoriesQuery,
  useRemoveCategoryMutation,
  useRemoveSubcategoryMutation,
  useUpdateCategoryMutation,
  useUpdateSubcategoryMutation,
} from "@/redux/features/category/category.api";
import { IVendorItem, useGetAllVendorsQuery } from "@/redux/features/vendor/vendor.api";
import { IApiError } from "@/types";
import { getActiveTenant, TENANT_CHANGED_EVENT } from "@/utils/tenantContext";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

export default function CategoryList() {
  const { currentUser, isSuperAdmin, isVendorOwner, vendorId: myVendorId, can } =
    usePermissions();
  const canCreate = isSuperAdmin || isVendorOwner || can("Category Management", "create");
  const canEdit = isSuperAdmin || isVendorOwner || can("Category Management", "edit");
  const canDelete = isSuperAdmin || isVendorOwner || can("Category Management", "delete");

  const [tenantState, setTenantState] = useState(() => getActiveTenant());
  useEffect(() => {
    const syncTenant = () => setTenantState(getActiveTenant());
    window.addEventListener(TENANT_CHANGED_EVENT, syncTenant);
    return () => window.removeEventListener(TENANT_CHANGED_EVENT, syncTenant);
  }, []);

  const [activeTab, setActiveTab] = useState<"categories" | "subcategories">("categories");
  const [catSearch, setCatSearch] = useState("");
  const [subSearch, setSubSearch] = useState("");
  const [filterParentId, setFilterParentId] = useState("all");

  // Queries
  const { data: categoriesRes, isLoading: isLoadingCats } = useGetAllCategoriesQuery(
    { limit: "200" },
    { skip: !currentUser?.email }
  );
  const { data: subcategoriesRes, isLoading: isLoadingSubs } = useGetAllSubcategoriesQuery(
    { limit: "300" },
    { skip: !currentUser?.email }
  );
  const { data: vendorsRes } = useGetAllVendorsQuery(
    { limit: "100" },
    { skip: !isSuperAdmin }
  );

  // Mutations
  const [addCategory, { isLoading: isCreatingCat }] = useAddCategoryMutation();
  const [updateCategory, { isLoading: isUpdatingCat }] = useUpdateCategoryMutation();
  const [removeCategory, { isLoading: isDeletingCat }] = useRemoveCategoryMutation();

  const [createSubcategory, { isLoading: isCreatingSub }] = useCreateSubcategoryMutation();
  const [updateSubcategory, { isLoading: isUpdatingSub }] = useUpdateSubcategoryMutation();
  const [removeSubcategory, { isLoading: isDeletingSub }] = useRemoveSubcategoryMutation();

  const categories: ICategoryApiItem[] = useMemo(() => {
    const raw = (categoriesRes as { data?: ICategoryApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [categoriesRes]);

  const subcategories: ISubcategoryApiItem[] = useMemo(() => {
    const raw = (subcategoriesRes as { data?: ISubcategoryApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [subcategoriesRes]);

  // Category Form State
  const [editingCategory, setEditingCategory] = useState<ICategoryApiItem | null>(null);
  const [catName, setCatName] = useState("");
  const [catStatus, setCatStatus] = useState<"Active" | "Inactive">("Active");
  const [catImageFile, setCatImageFile] = useState<File | null>(null);
  const [catImagePreview, setCatImagePreview] = useState<string | null>(null);
  const [catShowMeta, setCatShowMeta] = useState(true);
  const [catMetaTitle, setCatMetaTitle] = useState("");
  const [catMetaKeywords, setCatMetaKeywords] = useState("");
  const [catMetaDescription, setCatMetaDescription] = useState("");
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const catFileRef = useRef<HTMLInputElement>(null);

  const vendors: IVendorItem[] = useMemo(() => {
    const raw = (vendorsRes as { data?: IVendorItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [vendorsRes]);

  useEffect(() => {
    if (!editingCategory) {
      setSelectedVendorId(
        (prev) => prev || tenantState.vendorId || myVendorId || vendors[0]?._id || ""
      );
    }
  }, [editingCategory, tenantState.vendorId, myVendorId, vendors]);

  // Subcategory Form State
  const [editingSubcategory, setEditingSubcategory] = useState<ISubcategoryApiItem | null>(null);
  const [subName, setSubName] = useState("");
  const [subParentId, setSubParentId] = useState("");
  const [subStatus, setSubStatus] = useState<"Active" | "Inactive">("Active");
  const [subImageFile, setSubImageFile] = useState<File | null>(null);
  const [subImagePreview, setSubImagePreview] = useState<string | null>(null);
  const [subShowMeta, setSubShowMeta] = useState(true);
  const [subMetaTitle, setSubMetaTitle] = useState("");
  const [subMetaKeywords, setSubMetaKeywords] = useState("");
  const [subMetaDescription, setSubMetaDescription] = useState("");
  const subFileRef = useRef<HTMLInputElement>(null);

  // Pagination for subcategories
  const [subPage, setSubPage] = useState(1);
  const subPageSize = 10;

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "category" | "subcategory";
    id: string;
    name: string;
  } | null>(null);

  useEffect(() => {
    if (!subParentId && categories.length > 0) {
      setSubParentId(categories[0]._id);
    }
  }, [categories, subParentId]);

  const resetCategoryForm = () => {
    setEditingCategory(null);
    setCatName("");
    setCatStatus("Active");
    setCatImageFile(null);
    setCatImagePreview(null);
    setCatMetaTitle("");
    setCatMetaKeywords("");
    setCatMetaDescription("");
    if (catFileRef.current) catFileRef.current.value = "";
  };

  const resetSubcategoryForm = () => {
    setEditingSubcategory(null);
    setSubName("");
    setSubStatus("Active");
    setSubImageFile(null);
    setSubImagePreview(null);
    setSubMetaTitle("");
    setSubMetaKeywords("");
    setSubMetaDescription("");
    if (subFileRef.current) subFileRef.current.value = "";
  };

  const handleCatFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Category image size must be 5MB or less.");
      return;
    }
    setCatImageFile(file);
    setCatImagePreview(URL.createObjectURL(file));
  };

  const handleSubFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Subcategory image size must be 5MB or less.");
      return;
    }
    setSubImageFile(file);
    setSubImagePreview(URL.createObjectURL(file));
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      toast.error("Please enter a category name.");
      return;
    }

    const keywordsArray = catMetaKeywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);

    const payloadObj = {
      name: catName.trim(),
      status: catStatus,
      ...(catMetaTitle.trim() ? { metaTitle: catMetaTitle.trim() } : {}),
      ...(catMetaDescription.trim() ? { metaDescription: catMetaDescription.trim() } : {}),
      ...(keywordsArray.length > 0 ? { metaKeywords: keywordsArray } : {}),
      ...(!editingCategory && isSuperAdmin && (selectedVendorId || tenantState.vendorId)
        ? { vendor: selectedVendorId || tenantState.vendorId }
        : {}),
    };

    const formData = new FormData();
    formData.append("data", JSON.stringify(payloadObj));
    if (catImageFile) {
      formData.append("file", catImageFile);
    }

    try {
      if (editingCategory) {
        await updateCategory({
          categoryId: editingCategory._id,
          categoryInfo: formData,
        }).unwrap();
        toast.success(`Category "${catName.trim()}" updated successfully`);
      } else {
        await addCategory(formData).unwrap();
        toast.success(`Category "${catName.trim()}" created successfully`);
      }
      resetCategoryForm();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save category."));
    }
  };

  const handleSubcategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subParentId) {
      toast.error("Please select a parent category.");
      return;
    }
    if (!subName.trim()) {
      toast.error("Please enter a subcategory name.");
      return;
    }

    const keywordsArray = subMetaKeywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);

    const payloadObj = {
      name: subName.trim(),
      category: subParentId,
      status: subStatus,
      ...(subMetaTitle.trim() ? { metaTitle: subMetaTitle.trim() } : {}),
      ...(subMetaDescription.trim() ? { metaDescription: subMetaDescription.trim() } : {}),
      ...(keywordsArray.length > 0 ? { metaKeywords: keywordsArray } : {}),
    };

    const formData = new FormData();
    formData.append("data", JSON.stringify(payloadObj));
    if (subImageFile) {
      formData.append("file", subImageFile);
    }

    try {
      if (editingSubcategory) {
        await updateSubcategory({
          subcategoryId: editingSubcategory._id,
          subcategoryInfo: formData,
        }).unwrap();
        toast.success(`Subcategory "${subName.trim()}" updated successfully`);
      } else {
        await createSubcategory(formData).unwrap();
        toast.success(`Subcategory "${subName.trim()}" created successfully`);
      }
      resetSubcategoryForm();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save subcategory."));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === "category") {
        await removeCategory(deleteTarget.id).unwrap();
        toast.success(`Category "${deleteTarget.name}" deleted`);
        if (editingCategory?._id === deleteTarget.id) resetCategoryForm();
      } else {
        await removeSubcategory(deleteTarget.id).unwrap();
        toast.success(`Subcategory "${deleteTarget.name}" deleted`);
        if (editingSubcategory?._id === deleteTarget.id) resetSubcategoryForm();
      }
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete item."));
    }
  };

  const filteredCategories = useMemo(() => {
    const q = catSearch.toLowerCase().trim();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.metaTitle && c.metaTitle.toLowerCase().includes(q))
    );
  }, [categories, catSearch]);

  const filteredSubcategories = useMemo(() => {
    const q = subSearch.toLowerCase().trim();
    return subcategories.filter((s) => {
      const parentId = typeof s.category === "object" ? s.category?._id : s.category;
      const parentName = typeof s.category === "object" ? s.category?.name || "" : "";
      if (filterParentId !== "all" && parentId !== filterParentId) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        parentName.toLowerCase().includes(q) ||
        (s.metaTitle && s.metaTitle.toLowerCase().includes(q))
      );
    });
  }, [subcategories, subSearch, filterParentId]);

  const paginatedSubcategories = useMemo(() => {
    const start = (subPage - 1) * subPageSize;
    return filteredSubcategories.slice(start, start + subPageSize);
  }, [filteredSubcategories, subPage]);

  const totalSubPages = Math.ceil(filteredSubcategories.length / subPageSize) || 1;

  const getSubCountForCategory = (cat: ICategoryApiItem) => {
    if (typeof cat.subcategoriesCount === "number") return cat.subcategoriesCount;
    return subcategories.filter((s) => {
      const pId = typeof s.category === "object" ? s.category?._id : s.category;
      return pId === cat._id;
    }).length;
  };

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0c6760] dark:text-teal-400 tracking-tight">
          Manage Categories
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Categories & Subcategories stored per vendor/branch with dedicated Cloudinary folders (`erp/categories`, `erp/subcategories`) and SEO metadata.
        </p>
      </div>

      {/* Top Tabs Card */}
      <div className="bg-white dark:bg-[#181b24] p-3 sm:p-3.5 rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            setActiveTab("categories");
            resetCategoryForm();
          }}
          className={`flex items-center gap-2.5 px-4 py-2 rounded-md text-xs font-semibold transition-all cursor-pointer ${
            activeTab === "categories"
              ? "bg-[#0c6760]/10 dark:bg-[#0c6760]/20 text-[#0c6760] dark:text-teal-400 border border-[#0c6760]/30 dark:border-[#0c6760]/50 shadow-xs"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Categories</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
              activeTab === "categories"
                ? "bg-[#0c6760] text-white"
                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700"
            }`}
          >
            {categories.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("subcategories");
            resetSubcategoryForm();
          }}
          className={`flex items-center gap-2.5 px-4 py-2 rounded-md text-xs font-semibold transition-all cursor-pointer ${
            activeTab === "subcategories"
              ? "bg-[#0c6760]/10 dark:bg-[#0c6760]/20 text-[#0c6760] dark:text-teal-400 border border-[#0c6760]/30 dark:border-[#0c6760]/50 shadow-xs"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
          <span>Subcategories</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
              activeTab === "subcategories"
                ? "bg-[#0c6760] text-white"
                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700"
            }`}
          >
            {subcategories.length}
          </span>
        </button>
      </div>

      {/* CATEGORIES TAB */}
      {activeTab === "categories" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
          {/* Left Form Card */}
          <div className="lg:col-span-4">
            <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingCategory ? "Edit Category" : "Create Category"}
                </h2>
                <span className="px-3 py-0.5 rounded-full text-xs font-medium border border-[#0c6760]/30 text-[#0c6760] dark:text-teal-400 bg-[#0c6760]/5 dark:bg-[#0c6760]/10">
                  Product
                </span>
              </div>

              <form onSubmit={handleCategorySubmit} className="space-y-4">
                {!editingCategory && isSuperAdmin && !tenantState.vendorId && vendors.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Company / Vendor <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={selectedVendorId}
                      onChange={(e) => setSelectedVendorId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-slate-900 dark:text-white text-xs"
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
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Category Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Enter category name"
                    required
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0c6760]/30 focus:border-[#0c6760] text-xs"
                  />
                </div>

                {/* Single Image Upload -> Cloudinary erp/categories */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Category Image (Single Image)
                    </label>
                    <span className="text-[10px] text-slate-400">Cloudinary: erp/categories</span>
                  </div>

                  <input
                    ref={catFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCatFileChange}
                    className="hidden"
                  />

                  {catImagePreview ? (
                    <div className="relative rounded-md border border-slate-200 dark:border-slate-700 p-2 bg-slate-50 dark:bg-[#12141c] flex items-center gap-3">
                      <img
                        src={catImagePreview}
                        alt="Category preview"
                        className="w-16 h-16 rounded object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                          {catImageFile ? catImageFile.name : "Current Cloudinary Image"}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <button
                            type="button"
                            onClick={() => catFileRef.current?.click()}
                            className="text-[11px] font-semibold text-[#0c6760] dark:text-teal-400 hover:underline cursor-pointer"
                          >
                            Replace Image
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCatImageFile(null);
                              setCatImagePreview(null);
                              if (catFileRef.current) catFileRef.current.value = "";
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
                      onClick={() => catFileRef.current?.click()}
                      className="w-full py-5 px-3 border border-dashed border-slate-300 dark:border-slate-700 rounded-md bg-slate-50/70 dark:bg-[#12141c] hover:border-[#0c6760] transition-colors flex flex-col items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ImagePlus className="w-5 h-5 text-[#0c6760] dark:text-teal-400" />
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Upload Single Category Image
                      </span>
                      <span className="text-[10px] text-slate-400">
                        PNG, JPG, WEBP up to 5MB
                      </span>
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={catStatus}
                    onChange={(e) => setCatStatus(e.target.value as "Active" | "Inactive")}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-slate-900 dark:text-white text-xs cursor-pointer"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                {/* SEO / Meta Data Section */}
                <div className="rounded-md border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#12141c] p-3 space-y-3">
                  <button
                    type="button"
                    onClick={() => setCatShowMeta(!catShowMeta)}
                    className="w-full flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Tags className="w-3.5 h-3.5 text-[#0c6760]" />
                      Meta Data (SEO)
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        catShowMeta ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {catShowMeta && (
                    <div className="space-y-2.5 pt-1">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Meta Title
                        </label>
                        <input
                          type="text"
                          value={catMetaTitle}
                          onChange={(e) => setCatMetaTitle(e.target.value)}
                          placeholder="e.g. Premium Living Room Sofas"
                          className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Meta Keywords (comma separated)
                        </label>
                        <input
                          type="text"
                          value={catMetaKeywords}
                          onChange={(e) => setCatMetaKeywords(e.target.value)}
                          placeholder="sofa, furniture, living room"
                          className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Meta Description
                        </label>
                        <textarea
                          rows={2}
                          value={catMetaDescription}
                          onChange={(e) => setCatMetaDescription(e.target.value)}
                          placeholder="Short SEO description for search engines..."
                          className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {(canCreate || (editingCategory && canEdit)) && (
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="submit"
                      disabled={isCreatingCat || isUpdatingCat}
                      className="py-2.5 px-6 rounded-lg bg-[#0c6760] hover:bg-[#09544e] text-white font-medium text-xs shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {isCreatingCat || isUpdatingCat
                        ? "Saving..."
                        : editingCategory
                        ? "Update"
                        : "Submit"}
                    </button>
                    {editingCategory && (
                      <button
                        type="button"
                        onClick={resetCategoryForm}
                        className="py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                )}
              </form>
            </div>
          </div>

          {/* Right Category List Table */}
          <div className="lg:col-span-8">
            <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/60">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Category list
                </h2>
                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={catSearch}
                      onChange={(e) => setCatSearch(e.target.value)}
                      placeholder="Search categories..."
                      className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12141c]"
                    />
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#0c6760]/10 dark:bg-[#0c6760]/20 text-[#0c6760] dark:text-teal-400 border border-[#0c6760]/30">
                    {filteredCategories.length} categories
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 font-bold text-xs">
                      <th className="py-3.5 px-4 w-12 text-slate-400 font-semibold">#</th>
                      <th className="py-3.5 px-4 font-bold">Category</th>
                      <th className="py-3.5 px-4 font-bold">Meta Info</th>
                      <th className="py-3.5 px-4 font-bold text-center">Subcategories</th>
                      <th className="py-3.5 px-4 font-bold">Status</th>
                      <th className="py-3.5 px-4 font-bold text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {isLoadingCats ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-400">
                          Loading categories...
                        </td>
                      </tr>
                    ) : filteredCategories.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          No categories found. Create one on the left.
                        </td>
                      </tr>
                    ) : (
                      filteredCategories.map((cat, idx) => (
                        <tr
                          key={cat._id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3.5 px-4 text-slate-400 font-medium">{idx + 1}</td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              {cat.image || cat.thumbnail ? (
                                <img
                                  src={cat.image || cat.thumbnail}
                                  alt={cat.name}
                                  className="w-9 h-9 rounded object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                                  <Package className="w-4 h-4" />
                                </div>
                              )}
                              <div>
                                <p className="font-bold text-slate-900 dark:text-white">
                                  {cat.name}
                                </p>
                                <p className="text-[11px] font-mono text-slate-400">
                                  {cat.slug}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 max-w-[200px]">
                            {cat.metaTitle ? (
                              <div>
                                <p className="font-medium text-slate-700 dark:text-slate-200 truncate">
                                  {cat.metaTitle}
                                </p>
                                {cat.metaKeywords && cat.metaKeywords.length > 0 && (
                                  <p className="text-[10px] text-slate-400 truncate">
                                    {cat.metaKeywords.join(", ")}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[11px]">No meta title</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab("subcategories");
                                setSubParentId(cat._id);
                                setFilterParentId(cat._id);
                                setSubPage(1);
                              }}
                              className="inline-flex items-center justify-center px-3 py-0.5 rounded-full text-xs font-semibold bg-[#0c6760]/10 hover:bg-[#0c6760]/20 dark:bg-[#0c6760]/20 text-[#0c6760] dark:text-teal-400 border border-[#0c6760]/30 cursor-pointer"
                            >
                              {getSubCountForCategory(cat)}
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1.5 font-medium ${
                                cat.status === "Inactive"
                                  ? "text-rose-500"
                                  : "text-emerald-600 dark:text-emerald-400"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  cat.status === "Inactive" ? "bg-rose-500" : "bg-emerald-500"
                                }`}
                              />
                              <span>{cat.status || "Active"}</span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCategory(cat);
                                    setCatName(cat.name);
                                    setCatStatus(cat.status || "Active");
                                    setCatImageFile(null);
                                    setCatImagePreview(cat.image || cat.thumbnail || null);
                                    setCatMetaTitle(cat.metaTitle || "");
                                    setCatMetaKeywords((cat.metaKeywords || []).join(", "));
                                    setCatMetaDescription(cat.metaDescription || "");
                                  }}
                                  className="w-8 h-8 rounded-full bg-[#0c6760]/10 hover:bg-[#0c6760]/20 text-[#0c6760] dark:text-teal-400 flex items-center justify-center cursor-pointer"
                                  title="Edit category"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      type: "category",
                                      id: cat._id,
                                      name: cat.name,
                                    })
                                  }
                                  className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-500 dark:bg-rose-950/30 flex items-center justify-center cursor-pointer"
                                  title="Delete category"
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
            </div>
          </div>
        </div>
      )}

      {/* SUBCATEGORIES TAB */}
      {activeTab === "subcategories" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
          {/* Left Form Card */}
          <div className="lg:col-span-4">
            <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingSubcategory ? "Edit Subcategory" : "Create Subcategory"}
                </h2>
                <span className="px-3 py-0.5 rounded-full text-xs font-medium border border-[#0c6760]/30 text-[#0c6760] dark:text-teal-400 bg-[#0c6760]/5">
                  {categories.length} categories
                </span>
              </div>

              <form onSubmit={handleSubcategorySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Parent Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={subParentId}
                    onChange={(e) => setSubParentId(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-slate-900 dark:text-white text-xs cursor-pointer"
                  >
                    <option value="">Select parent category</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Subcategory Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    placeholder="Enter subcategory name"
                    required
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-slate-900 dark:text-white placeholder-slate-400 text-xs"
                  />
                </div>

                {/* Optional Single Subcategory Image -> Cloudinary erp/subcategories */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Subcategory Image (Optional)
                    </label>
                    <span className="text-[10px] text-slate-400">
                      Cloudinary: erp/subcategories
                    </span>
                  </div>

                  <input
                    ref={subFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSubFileChange}
                    className="hidden"
                  />

                  {subImagePreview ? (
                    <div className="rounded-md border border-slate-200 dark:border-slate-700 p-2 bg-slate-50 dark:bg-[#12141c] flex items-center gap-3">
                      <img
                        src={subImagePreview}
                        alt="Subcategory preview"
                        className="w-12 h-12 rounded object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                          {subImageFile ? subImageFile.name : "Current Cloudinary Image"}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => subFileRef.current?.click()}
                            className="text-[11px] font-semibold text-[#0c6760] hover:underline cursor-pointer"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSubImageFile(null);
                              setSubImagePreview(null);
                              if (subFileRef.current) subFileRef.current.value = "";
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
                      onClick={() => subFileRef.current?.click()}
                      className="w-full py-3.5 px-3 border border-dashed border-slate-300 dark:border-slate-700 rounded-md bg-slate-50/70 dark:bg-[#12141c] hover:border-[#0c6760] flex items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      <ImagePlus className="w-4 h-4 text-[#0c6760]" />
                      <span>Upload Subcategory Image</span>
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={subStatus}
                    onChange={(e) => setSubStatus(e.target.value as "Active" | "Inactive")}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-slate-900 dark:text-white text-xs cursor-pointer"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                {/* SEO / Meta Data Section for Subcategory */}
                <div className="rounded-md border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#12141c] p-3 space-y-3">
                  <button
                    type="button"
                    onClick={() => setSubShowMeta(!subShowMeta)}
                    className="w-full flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Tags className="w-3.5 h-3.5 text-[#0c6760]" />
                      Meta Data (SEO)
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        subShowMeta ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {subShowMeta && (
                    <div className="space-y-2.5 pt-1">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Meta Title
                        </label>
                        <input
                          type="text"
                          value={subMetaTitle}
                          onChange={(e) => setSubMetaTitle(e.target.value)}
                          placeholder="e.g. Modern Kids Wear Collection"
                          className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Meta Keywords (comma separated)
                        </label>
                        <input
                          type="text"
                          value={subMetaKeywords}
                          onChange={(e) => setSubMetaKeywords(e.target.value)}
                          placeholder="kids, clothing, apparel"
                          className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          Meta Description
                        </label>
                        <textarea
                          rows={2}
                          value={subMetaDescription}
                          onChange={(e) => setSubMetaDescription(e.target.value)}
                          placeholder="Short SEO description for this subcategory..."
                          className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {(canCreate || (editingSubcategory && canEdit)) && (
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="submit"
                      disabled={isCreatingSub || isUpdatingSub}
                      className="py-2.5 px-6 rounded-lg bg-[#0c6760] hover:bg-[#09544e] text-white font-medium text-xs shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {isCreatingSub || isUpdatingSub
                        ? "Saving..."
                        : editingSubcategory
                        ? "Update"
                        : "Submit"}
                    </button>
                    {editingSubcategory && (
                      <button
                        type="button"
                        onClick={resetSubcategoryForm}
                        className="py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                )}
              </form>
            </div>
          </div>

          {/* Right Subcategory List Table */}
          <div className="lg:col-span-8">
            <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/60">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Subcategory list
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={subSearch}
                      onChange={(e) => {
                        setSubSearch(e.target.value);
                        setSubPage(1);
                      }}
                      placeholder="Search subcategories..."
                      className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12141c]"
                    />
                  </div>
                  <select
                    value={filterParentId}
                    onChange={(e) => {
                      setFilterParentId(e.target.value);
                      setSubPage(1);
                    }}
                    className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                  >
                    <option value="all">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#0c6760]/10 dark:bg-[#0c6760]/20 text-[#0c6760] dark:text-teal-400 border border-[#0c6760]/30">
                    {filteredSubcategories.length} items
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 font-bold text-xs">
                      <th className="py-3.5 px-4 w-12 text-slate-400 font-semibold">#</th>
                      <th className="py-3.5 px-4 font-bold">Name</th>
                      <th className="py-3.5 px-4 font-bold">Category</th>
                      <th className="py-3.5 px-4 font-bold">Meta Info</th>
                      <th className="py-3.5 px-4 font-bold">Status</th>
                      <th className="py-3.5 px-4 font-bold text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {isLoadingSubs ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-400">
                          Loading subcategories...
                        </td>
                      </tr>
                    ) : paginatedSubcategories.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          No subcategories found.
                        </td>
                      </tr>
                    ) : (
                      paginatedSubcategories.map((sub, idx) => {
                        const parentId =
                          typeof sub.category === "object"
                            ? sub.category?._id
                            : sub.category;
                        const parentName =
                          typeof sub.category === "object"
                            ? sub.category?.name
                            : categories.find((c) => c._id === sub.category)?.name || "General";

                        return (
                          <tr
                            key={sub._id}
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="py-3.5 px-4 text-slate-400 font-medium">
                              {(subPage - 1) * subPageSize + idx + 1}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2.5">
                                {sub.image && (
                                  <img
                                    src={sub.image}
                                    alt={sub.name}
                                    className="w-8 h-8 rounded object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                  />
                                )}
                                <div>
                                  <p className="font-bold text-slate-900 dark:text-white">
                                    {sub.name}
                                  </p>
                                  <p className="text-[11px] font-mono text-slate-400">
                                    {sub.slug}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-medium text-slate-600 dark:text-slate-300">
                              {parentName}
                            </td>
                            <td className="py-3.5 px-4 max-w-[180px]">
                              {sub.metaTitle ? (
                                <div>
                                  <p className="font-medium text-slate-700 dark:text-slate-200 truncate">
                                    {sub.metaTitle}
                                  </p>
                                  {sub.metaKeywords && sub.metaKeywords.length > 0 && (
                                    <p className="text-[10px] text-slate-400 truncate">
                                      {sub.metaKeywords.join(", ")}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-400 text-[11px]">No meta title</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1.5 font-medium ${
                                  sub.status === "Inactive"
                                    ? "text-rose-500"
                                    : "text-emerald-600 dark:text-emerald-400"
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    sub.status === "Inactive"
                                      ? "bg-rose-500"
                                      : "bg-emerald-500"
                                  }`}
                                />
                                <span>{sub.status || "Active"}</span>
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <div className="flex items-center justify-center gap-2">
                                {canEdit && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSubcategory(sub);
                                      setSubName(sub.name);
                                      setSubParentId(parentId || "");
                                      setSubStatus(sub.status || "Active");
                                      setSubImageFile(null);
                                      setSubImagePreview(sub.image || null);
                                      setSubMetaTitle(sub.metaTitle || "");
                                      setSubMetaKeywords((sub.metaKeywords || []).join(", "));
                                      setSubMetaDescription(sub.metaDescription || "");
                                    }}
                                    className="w-8 h-8 rounded-full bg-[#0c6760]/10 hover:bg-[#0c6760]/20 text-[#0c6760] dark:text-teal-400 flex items-center justify-center cursor-pointer"
                                    title="Edit subcategory"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteTarget({
                                        type: "subcategory",
                                        id: sub._id,
                                        name: sub.name,
                                      })
                                    }
                                    className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-500 dark:bg-rose-950/30 flex items-center justify-center cursor-pointer"
                                    title="Delete subcategory"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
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

              {filteredSubcategories.length > 0 && (
                <div className="p-4 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs text-slate-500">
                  <div>
                    Showing{" "}
                    <strong>{(subPage - 1) * subPageSize + 1}</strong> to{" "}
                    <strong>
                      {Math.min(subPage * subPageSize, filteredSubcategories.length)}
                    </strong>{" "}
                    of <strong>{filteredSubcategories.length}</strong> results
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={subPage <= 1}
                      onClick={() => setSubPage((p) => Math.max(1, p - 1))}
                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2">
                      {subPage} / {totalSubPages}
                    </span>
                    <button
                      type="button"
                      disabled={subPage >= totalSubPages}
                      onClick={() => setSubPage((p) => Math.min(totalSubPages, p + 1))}
                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-sm rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Delete {deleteTarget.type === "category" ? "Category" : "Subcategory"}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Are you sure you want to delete <strong>{deleteTarget.name}</strong>?
                  {deleteTarget.type === "category" &&
                    " Its subcategories and Cloudinary image will also be removed."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-slate-400 hover:text-slate-600 ml-auto"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingCat || isDeletingSub}
                onClick={confirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                {isDeletingCat || isDeletingSub ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
