import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Compass,
  Edit2,
  ListChecks,
  Plus,
  Search,
  Shirt,
  Star,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import {
  IVariantApiItem,
  TVariantType,
  useCreateVariantMutation,
  useGetAllVariantsQuery,
  useRemoveVariantMutation,
  useUpdateVariantMutation,
} from "@/redux/features/variant/variant.api";
import { IVendorItem, useGetAllVendorsQuery } from "@/redux/features/vendor/vendor.api";
import { IApiError } from "@/types";
import { getActiveTenant, TENANT_CHANGED_EVENT } from "@/utils/tenantContext";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

const TAB_META: Record<
  TVariantType,
  { label: string; singular: string; placeholderName: string; placeholderOpts: string }
> = {
  Attribute: {
    label: "Variant Attributes",
    singular: "Attribute",
    placeholderName: "e.g. Color / Apparel Size / Shoe Size",
    placeholderOpts: "e.g. S, M, L, XL",
  },
  Unit: {
    label: "Measurement Units",
    singular: "Unit",
    placeholderName: "e.g. Kilogram / Piece",
    placeholderOpts: "e.g. 250g, 500g, 1kg",
  },
  Specification: {
    label: "Product Specifications",
    singular: "Specification",
    placeholderName: "e.g. T-Shirt Fabric & Fit Specs",
    placeholderOpts: "Fabric: 100% Cotton (220+ GSM), Fitting: Oversized Drop Shoulder",
  },
  FabricCare: {
    label: "Fabric & Care",
    singular: "Care Instruction",
    placeholderName: "e.g. Heavyweight Cotton Care",
    placeholderOpts: "Machine wash cold inside out, Do not bleach, Line dry in shade",
  },
};

export default function AttributeList() {
  const { currentUser, isSuperAdmin, isVendorOwner, vendorId: myVendorId, can } =
    usePermissions();
  const canCreate = isSuperAdmin || isVendorOwner || can("Product Management", "create");
  const canEdit = isSuperAdmin || isVendorOwner || can("Product Management", "edit");
  const canDelete = isSuperAdmin || isVendorOwner || can("Product Management", "delete");

  const [tenantState, setTenantState] = useState(() => getActiveTenant());
  useEffect(() => {
    const syncTenant = () => setTenantState(getActiveTenant());
    window.addEventListener(TENANT_CHANGED_EVENT, syncTenant);
    return () => window.removeEventListener(TENANT_CHANGED_EVENT, syncTenant);
  }, []);

  const [activeTab, setActiveTab] = useState<TVariantType>("Attribute");
  const [searchQuery, setSearchQuery] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const { data: variantsRes, isLoading } = useGetAllVariantsQuery(
    { limit: "300" },
    { skip: !currentUser?.email }
  );
  const { data: vendorsRes } = useGetAllVendorsQuery(
    { limit: "100" },
    { skip: !isSuperAdmin }
  );

  const [createVariant, { isLoading: isCreating }] = useCreateVariantMutation();
  const [updateVariant, { isLoading: isUpdating }] = useUpdateVariantMutation();
  const [removeVariant, { isLoading: isDeleting }] = useRemoveVariantMutation();

  const allItems: IVariantApiItem[] = useMemo(() => {
    const raw = (variantsRes as { data?: IVariantApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [variantsRes]);

  const vendors: IVendorItem[] = useMemo(() => {
    const raw = (vendorsRes as { data?: IVendorItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [vendorsRes]);

  const counts = useMemo(() => {
    return {
      Attribute: allItems.filter((i) => !i.type || i.type === "Attribute").length,
      Unit: allItems.filter((i) => i.type === "Unit").length,
      Specification: allItems.filter((i) => i.type === "Specification").length,
      FabricCare: allItems.filter((i) => i.type === "FabricCare").length,
    };
  }, [allItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return allItems.filter((item) => {
      const itemType: TVariantType = item.type || "Attribute";
      if (itemType !== activeTab) return false;
      if (favoritesOnly && !item.isFavorite) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.shortName && item.shortName.toLowerCase().includes(q)) ||
        (item.options || []).some((o) => o.toLowerCase().includes(q))
      );
    });
  }, [allItems, activeTab, favoritesOnly, searchQuery]);

  // Form state
  const [editingItem, setEditingItem] = useState<IVariantApiItem | null>(null);
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [optionsInput, setOptionsInput] = useState("");
  const [isFavorite, setIsFavorite] = useState(true);
  const [status, setStatus] = useState<"Active" | "Inactive">("Active");
  const [selectedVendorId, setSelectedVendorId] = useState("");

  useEffect(() => {
    if (!editingItem) {
      setSelectedVendorId(
        (prev) => prev || tenantState.vendorId || myVendorId || vendors[0]?._id || ""
      );
    }
  }, [editingItem, tenantState.vendorId, myVendorId, vendors]);

  // Options Modal state
  const [optionModalItem, setOptionModalItem] = useState<IVariantApiItem | null>(null);
  const [newOptionValue, setNewOptionValue] = useState("");

  // Delete Modal state
  const [deleteTarget, setDeleteTarget] = useState<IVariantApiItem | null>(null);

  const resetForm = () => {
    setEditingItem(null);
    setName("");
    setShortName("");
    setOptionsInput("");
    setIsFavorite(true);
    setStatus("Active");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(`Please enter a ${TAB_META[activeTab].singular.toLowerCase()} name.`);
      return;
    }

    const parsedOptions = optionsInput
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean);

    try {
      if (editingItem) {
        await updateVariant({
          variantId: editingItem._id,
          variantInfo: {
            name: name.trim(),
            type: activeTab,
            shortName: activeTab === "Unit" ? shortName.trim() || undefined : undefined,
            options: parsedOptions,
            isFavorite,
            status,
          },
        }).unwrap();
        toast.success(`${TAB_META[activeTab].singular} "${name.trim()}" updated`);
      } else {
        await createVariant({
          name: name.trim(),
          type: activeTab,
          shortName: activeTab === "Unit" ? shortName.trim() || undefined : undefined,
          options: parsedOptions,
          isFavorite,
          status,
          ...(isSuperAdmin && (selectedVendorId || tenantState.vendorId)
            ? { vendor: selectedVendorId || tenantState.vendorId }
            : {}),
        }).unwrap();
        toast.success(`${TAB_META[activeTab].singular} "${name.trim()}" created`);
      }
      resetForm();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, `Failed to save item.`));
    }
  };

  const handleToggleFavorite = async (item: IVariantApiItem) => {
    if (!canEdit) return;
    const nextFav = !item.isFavorite;
    try {
      await updateVariant({
        variantId: item._id,
        variantInfo: { isFavorite: nextFav },
      }).unwrap();
      toast.success(
        nextFav
          ? `Starred "${item.name}" to show in Create Product`
          : `Removed "${item.name}" from Create Product favorites`
      );
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update favorite status."));
    }
  };

  const handleAddOption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!optionModalItem || !newOptionValue.trim()) return;

    const trimmed = newOptionValue.trim();
    const currentOptions = optionModalItem.options || [];
    if (currentOptions.includes(trimmed)) {
      toast.error("Option already exists");
      return;
    }

    const updatedOptions = [...currentOptions, trimmed];
    try {
      const res = await updateVariant({
        variantId: optionModalItem._id,
        variantInfo: { options: updatedOptions },
      }).unwrap();
      setOptionModalItem(res?.data || { ...optionModalItem, options: updatedOptions });
      setNewOptionValue("");
      toast.success(`Added "${trimmed}"`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to add option."));
    }
  };

  const handleRemoveOption = async (optToRemove: string) => {
    if (!optionModalItem) return;
    const updatedOptions = (optionModalItem.options || []).filter((o) => o !== optToRemove);
    try {
      const res = await updateVariant({
        variantId: optionModalItem._id,
        variantInfo: { options: updatedOptions },
      }).unwrap();
      setOptionModalItem(res?.data || { ...optionModalItem, options: updatedOptions });
      toast.success(`Removed "${optToRemove}"`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to remove option."));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await removeVariant(deleteTarget._id).unwrap();
      toast.success(`"${deleteTarget.name}" deleted`);
      if (editingItem?._id === deleteTarget._id) resetForm();
      setDeleteTarget(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete item."));
    }
  };

  const currentMeta = TAB_META[activeTab];

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0c6760] dark:text-teal-400 tracking-tight">
          Variants, Units & Product Presets
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Manage Variant Attributes, Measurement Units, Specifications, and Fabric & Care presets. Star (⭐) items to show them automatically in Create Product.
        </p>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-[#181b24] p-3 rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs flex flex-wrap items-center gap-2.5">
        {(
          [
            { key: "Attribute", icon: Tag },
            { key: "Unit", icon: Compass },
            { key: "Specification", icon: ListChecks },
            { key: "FabricCare", icon: Shirt },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                resetForm();
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? "bg-[#0c6760]/10 dark:bg-[#0c6760]/20 text-[#0c6760] dark:text-teal-400 border border-[#0c6760]/30"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{TAB_META[tab.key].label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  active
                    ? "bg-[#0c6760] text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
        {/* Left Form Card */}
        <div className="lg:col-span-4">
          <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingItem ? `Edit ${currentMeta.singular}` : `Create ${currentMeta.singular}`}
              </h2>
              <span className="px-3 py-0.5 rounded-full text-xs font-medium border border-[#0c6760]/30 text-[#0c6760] dark:text-teal-400 bg-[#0c6760]/5">
                {currentMeta.singular}
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!editingItem && isSuperAdmin && !tenantState.vendorId && vendors.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Company / Vendor <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={selectedVendorId}
                    onChange={(e) => setSelectedVendorId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-xs"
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
                  {currentMeta.singular} Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={currentMeta.placeholderName}
                  className="w-full px-3.5 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-xs"
                />
              </div>

              {activeTab === "Unit" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Short Name / Symbol
                  </label>
                  <input
                    type="text"
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value)}
                    placeholder="e.g. kg, pcs, ltr, box"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {activeTab === "Unit"
                    ? "Pack / Sub-unit Values (comma separated)"
                    : activeTab === "Specification" || activeTab === "FabricCare"
                    ? "Preset Lines / Items (comma separated)"
                    : "Options (comma separated)"}
                </label>
                <textarea
                  rows={activeTab === "Specification" || activeTab === "FabricCare" ? 3 : 2}
                  value={optionsInput}
                  onChange={(e) => setOptionsInput(e.target.value)}
                  placeholder={currentMeta.placeholderOpts}
                  className="w-full px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-xs resize-none"
                />
              </div>

              {/* Star / Favorite Toggle */}
              <label className="flex items-center gap-2.5 p-2.5 rounded-md border border-amber-200/70 dark:border-amber-800/40 bg-amber-50/40 dark:bg-amber-950/20 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={isFavorite}
                  onChange={(e) => setIsFavorite(e.target.checked)}
                  className="rounded text-amber-500"
                />
                <Star
                  className={`w-4 h-4 ${
                    isFavorite ? "fill-amber-400 text-amber-500" : "text-slate-400"
                  }`}
                />
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Star favorite (Show in Create Product)
                </span>
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Status <span className="text-rose-500">*</span>
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "Active" | "Inactive")}
                  className="w-full px-3.5 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-xs"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              {(canCreate || (editingItem && canEdit)) && (
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={isCreating || isUpdating}
                    className="py-2.5 px-6 rounded-lg bg-[#0c6760] hover:bg-[#09544e] text-white font-medium text-xs shadow-xs disabled:opacity-60 cursor-pointer"
                  >
                    {isCreating || isUpdating
                      ? "Saving..."
                      : editingItem
                      ? `Update ${currentMeta.singular}`
                      : `Save ${currentMeta.singular}`}
                  </button>
                  {editingItem && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Right List Table */}
        <div className="lg:col-span-8">
          <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/60">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Manage {currentMeta.label}
              </h2>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setFavoritesOnly(!favoritesOnly)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition cursor-pointer ${
                    favoritesOnly
                      ? "bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/40 dark:border-amber-700 dark:text-amber-300"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      favoritesOnly ? "fill-amber-400 text-amber-500" : ""
                    }`}
                  />
                  Starred
                </button>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${currentMeta.label.toLowerCase()}...`}
                    className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12141c]"
                  />
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#0c6760]/10 text-[#0c6760] dark:text-teal-400 border border-[#0c6760]/30">
                  {filteredItems.length} items
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 font-bold">
                    <th className="py-3.5 px-4 w-12 text-center">Star</th>
                    <th className="py-3.5 px-4">Name</th>
                    {activeTab === "Unit" && <th className="py-3.5 px-4">Short Name</th>}
                    <th className="py-3.5 px-4">Options / Presets</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {isLoading ? (
                    <tr>
                      <td
                        colSpan={activeTab === "Unit" ? 6 : 5}
                        className="py-10 text-center text-slate-400"
                      >
                        Loading...
                      </td>
                    </tr>
                  ) : filteredItems.length === 0 ? (
                    <tr>
                      <td
                        colSpan={activeTab === "Unit" ? 6 : 5}
                        className="py-12 text-center text-slate-400"
                      >
                        No items found. Create one on the left.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const opts = item.options || [];
                      const visibleOptions = opts.slice(0, 3);
                      const remainingCount = opts.length - 3;

                      return (
                        <tr
                          key={item._id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-4 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleFavorite(item)}
                              title={
                                item.isFavorite
                                  ? "Starred for Create Product (click to unstar)"
                                  : "Click to star for Create Product"
                              }
                              className="p-1.5 rounded-full hover:bg-amber-50 dark:hover:bg-amber-950/30 transition cursor-pointer"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  item.isFavorite
                                    ? "fill-amber-400 text-amber-500"
                                    : "text-slate-300 dark:text-slate-600"
                                }`}
                              />
                            </button>
                          </td>
                          <td className="py-4 px-4 font-bold text-slate-900 dark:text-white">
                            {item.name}
                          </td>
                          {activeTab === "Unit" && (
                            <td className="py-4 px-4 font-mono text-slate-600 dark:text-slate-300">
                              {item.shortName || "—"}
                            </td>
                          )}
                          <td className="py-4 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {visibleOptions.map((opt, oIdx) => (
                                <span
                                  key={oIdx}
                                  className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60 max-w-[220px] truncate"
                                  title={opt}
                                >
                                  {opt}
                                </span>
                              ))}
                              {remainingCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setOptionModalItem(item)}
                                  className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-pointer"
                                >
                                  +{remainingCount} more
                                </button>
                              )}
                              {opts.length === 0 && (
                                <span className="text-slate-400 italic text-[11px]">
                                  No options yet
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span
                              className={`inline-flex items-center gap-1.5 font-medium ${
                                item.status === "Inactive"
                                  ? "text-rose-500"
                                  : "text-emerald-600 dark:text-emerald-400"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  item.status === "Inactive" ? "bg-rose-500" : "bg-emerald-500"
                                }`}
                              />
                              <span>{item.status}</span>
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              {canEdit && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingItem(item);
                                      setName(item.name);
                                      setShortName(item.shortName || "");
                                      setOptionsInput((item.options || []).join(", "));
                                      setIsFavorite(Boolean(item.isFavorite));
                                      setStatus(item.status || "Active");
                                    }}
                                    className="w-8 h-8 rounded-full bg-[#0c6760]/10 hover:bg-[#0c6760]/20 text-[#0c6760] dark:text-teal-400 flex items-center justify-center cursor-pointer"
                                    title="Edit"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOptionModalItem(item);
                                      setNewOptionValue("");
                                    }}
                                    className="w-8 h-8 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-600 dark:bg-amber-950/30 flex items-center justify-center cursor-pointer"
                                    title="Manage options"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(item)}
                                  className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-500 dark:bg-rose-950/30 flex items-center justify-center cursor-pointer"
                                  title="Delete"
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
          </div>
        </div>
      </div>

      {/* MANAGE OPTIONS MODAL */}
      {optionModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#181b24] w-full max-w-md rounded-md shadow-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Options for {optionModalItem.name}
              </h3>
              <button
                type="button"
                onClick={() => setOptionModalItem(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddOption} className="flex gap-2">
              <input
                type="text"
                value={newOptionValue}
                onChange={(e) => setNewOptionValue(e.target.value)}
                placeholder="Add new option..."
                className="flex-1 px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
              />
              <button
                type="submit"
                disabled={isUpdating}
                className="px-4 py-2 text-xs font-semibold rounded-md bg-[#0c6760] text-white cursor-pointer"
              >
                Add
              </button>
            </form>

            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pt-1">
              {(optionModalItem.options || []).map((opt) => (
                <span
                  key={opt}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  <span>{opt}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(opt)}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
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
                  Delete {deleteTarget.type || "Attribute"}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Are you sure you want to delete <strong>{deleteTarget.name}</strong>?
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
