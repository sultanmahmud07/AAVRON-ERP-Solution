/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  Globe,
  GripVertical,
  ImagePlus,
  Layers,
  PackageX,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  TrendingUp,
  Warehouse as WarehouseIcon,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import { IBranchApiItem, useGetAllBranchesQuery } from "@/redux/features/branch/branch.api";
import { IBrandApiItem, useGetAllBrandsQuery } from "@/redux/features/brand/brand.api";
import {
  ICategoryApiItem,
  ISubcategoryApiItem,
  useGetAllCategoriesQuery,
  useGetAllSubcategoriesQuery,
} from "@/redux/features/category/category.api";
import {
  IProductColorApiItem,
  IProductVariantApiItem,
  useAddProductMutation,
  useGetProductDetailsQuery,
  useUpdateProductMutation,
} from "@/redux/features/product/product.api";
import {
  IVariantApiItem,
  TVariantType,
  useCreateVariantMutation,
  useGetAllVariantsQuery,
  useUpdateVariantMutation,
} from "@/redux/features/variant/variant.api";
import { IVendorItem, useGetAllVendorsQuery } from "@/redux/features/vendor/vendor.api";
import {
  IWarehouseApiItem,
  useGetAllWarehousesQuery,
} from "@/redux/features/warehouse/warehouse.api";
import { IApiError } from "@/types";
import { getActiveTenant, TENANT_CHANGED_EVENT } from "@/utils/tenantContext";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

const sanitizeSlugTyping = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");

const COLOR_HEX_MAP: Record<string, string> = {
  black: "#111827",
  "vintage black": "#111827",
  white: "#F9FAFB",
  "pure white": "#F9FAFB",
  navy: "#1E3A8A",
  "navy blue": "#1E3A8A",
  blue: "#2563EB",
  red: "#DC2626",
  maroon: "#7F1D1D",
  brown: "#5C3A28",
  "coffee brown": "#5C3A28",
  olive: "#3F6212",
  "olive green": "#3F6212",
  green: "#15803D",
  charcoal: "#374151",
  grey: "#6B7280",
  gray: "#6B7280",
  beige: "#D4B996",
  cream: "#FEF3C7",
  yellow: "#EAB308",
  orange: "#EA580C",
  purple: "#7E22CE",
  pink: "#DB2777",
};

const resolveColorHex = (colorName: string) => {
  const lower = colorName.toLowerCase().trim();
  if (COLOR_HEX_MAP[lower]) return COLOR_HEX_MAP[lower];
  for (const [key, hex] of Object.entries(COLOR_HEX_MAP)) {
    if (lower.includes(key)) return hex;
  }
  return "#475569";
};

const isColorAttribute = (attr: IVariantApiItem) => {
  const n = attr.name.toLowerCase();
  return n.includes("color") || n.includes("colour");
};

interface VariantMatrixRow extends IProductVariantApiItem {
  id: string;
  selected: boolean;
}

type GalleryMediaItem =
  | { id: string; kind: "existing"; url: string }
  | { id: string; kind: "pending"; file: File; previewUrl: string };

export default function CreateProduct() {
  const navigate = useNavigate();
  const { id: editProductId } = useParams<{ id?: string }>();
  const isEditMode = Boolean(editProductId);

  const { currentUser, isSuperAdmin, isVendorOwner, vendorId: myVendorId, can } =
    usePermissions();
  const canEditVariants = isSuperAdmin || isVendorOwner || can("Product Management", "edit");

  const [tenantState, setTenantState] = useState(() => getActiveTenant());
  useEffect(() => {
    const syncTenant = () => setTenantState(getActiveTenant());
    window.addEventListener(TENANT_CHANGED_EVENT, syncTenant);
    return () => window.removeEventListener(TENANT_CHANGED_EVENT, syncTenant);
  }, []);

  // Live API queries
  const { data: editProductRes, isLoading: isLoadingEdit } = useGetProductDetailsQuery(
    editProductId || "",
    { skip: !isEditMode || !editProductId }
  );
  const { data: categoriesRes } = useGetAllCategoriesQuery(
    { limit: "200" },
    { skip: !currentUser?.email }
  );
  const { data: subcategoriesRes } = useGetAllSubcategoriesQuery(
    { limit: "300" },
    { skip: !currentUser?.email }
  );
  const { data: brandsRes } = useGetAllBrandsQuery(
    { limit: "200" },
    { skip: !currentUser?.email }
  );
  const { data: variantsRes } = useGetAllVariantsQuery(
    { limit: "300" },
    { skip: !currentUser?.email }
  );
  const { data: warehousesRes } = useGetAllWarehousesQuery(
    { limit: "200" },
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

  const [addProduct, { isLoading: isCreating }] = useAddProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const [createVariantPreset] = useCreateVariantMutation();
  const [updateVariantPreset] = useUpdateVariantMutation();

  const categories: ICategoryApiItem[] = useMemo(() => {
    const raw = (categoriesRes as { data?: ICategoryApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [categoriesRes]);

  const subcategories: ISubcategoryApiItem[] = useMemo(() => {
    const raw = (subcategoriesRes as { data?: ISubcategoryApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [subcategoriesRes]);

  const brands: IBrandApiItem[] = useMemo(() => {
    const raw = (brandsRes as { data?: IBrandApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [brandsRes]);

  const variantItems: IVariantApiItem[] = useMemo(() => {
    const raw = (variantsRes as { data?: IVariantApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [variantsRes]);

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

  const activeAttributes = useMemo(
    () =>
      variantItems
        .filter((v) => (!v.type || v.type === "Attribute") && v.status !== "Inactive")
        .sort((a, b) => Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite))),
    [variantItems]
  );

  const unitOptions = useMemo(() => {
    const units = variantItems.filter((v) => v.type === "Unit" && v.status !== "Inactive");
    return units.length > 0
      ? units.map((u) => (u.shortName ? `${u.name} (${u.shortName})` : u.name))
      : ["Piece (pc)", "Kilogram (kg)", "Box (box)", "Dozen (doz)", "Pair (pair)"];
  }, [variantItems]);

  const specPresetGroups = useMemo(
    () =>
      variantItems
        .filter((v) => v.type === "Specification" && v.status !== "Inactive")
        .sort((a, b) => Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite))),
    [variantItems]
  );

  const carePresetGroups = useMemo(
    () =>
      variantItems
        .filter((v) => v.type === "FabricCare" && v.status !== "Inactive")
        .sort((a, b) => Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite))),
    [variantItems]
  );

  const allSpecPresetLines = useMemo(() => {
    const lines: { text: string; isFavorite: boolean; groupName: string }[] = [];
    for (const g of specPresetGroups) {
      const items = g.options?.length ? g.options : [g.name];
      for (const text of items) {
        if (!lines.some((l) => l.text === text)) {
          lines.push({ text, isFavorite: Boolean(g.isFavorite), groupName: g.name });
        }
      }
    }
    return lines;
  }, [specPresetGroups]);

  const allCarePresetLines = useMemo(() => {
    const lines: { text: string; isFavorite: boolean; groupName: string }[] = [];
    for (const g of carePresetGroups) {
      const items = g.options?.length ? g.options : [g.name];
      for (const text of items) {
        if (!lines.some((l) => l.text === text)) {
          lines.push({ text, isFavorite: Boolean(g.isFavorite), groupName: g.name });
        }
      }
    }
    return lines;
  }, [carePresetGroups]);

  // Basic Information State
  const [productName, setProductName] = useState("");
  const [slug, setSlug] = useState("");
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
  const [subtitle, setSubtitle] = useState("");
  const [sku, setSku] = useState(() => Math.floor(100000 + Math.random() * 900000).toString());
  const [barcode, setBarcode] = useState("");
  const [brandId, setBrandId] = useState("");
  const [brandName, setBrandName] = useState("");
  const [model, setModel] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [subcategoryName, setSubcategoryName] = useState("");
  const [subcategorySlug, setSubcategorySlug] = useState("");
  const [unit, setUnit] = useState("Piece (pc)");
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const [selectedBranchId, setSelectedBranchId] = useState("");

  // Storefront Copy, Specs & Care State (ARVYNO Theme)
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [details, setDetails] = useState<string[]>([]);
  const [newDetailLine, setNewDetailLine] = useState("");
  const [showAllSpecPresets, setShowAllSpecPresets] = useState(false);
  const [fabricCare, setFabricCare] = useState<string[]>([]);
  const [newCareLine, setNewCareLine] = useState("");
  const [showAllCarePresets, setShowAllCarePresets] = useState(false);
  const [isNew, setIsNew] = useState(true);
  const [isTrending, setIsTrending] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);

  // Pricing & Inventory State
  const [purchasePrice, setPurchasePrice] = useState<number | "">("");
  const [salePrice, setSalePrice] = useState<number | "">("");
  const [compareAtPrice, setCompareAtPrice] = useState<number | "">("");
  const [quantity, setQuantity] = useState<number>(0);
  const [alertQuantity, setAlertQuantity] = useState<number>(10);

  // Warehouse Selection State
  const [warehouseEnabled, setWarehouseEnabled] = useState(false);
  const [warehouseId, setWarehouseId] = useState("");
  const [warehouseSection, setWarehouseSection] = useState("");
  const [warehouseSubsection, setWarehouseSubsection] = useState("");

  // Media Gallery State (Unified ordered gallery for drag & drop upload + reorder)
  const [galleryImages, setGalleryImages] = useState<GalleryMediaItem[]>([]);
  const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);
  const [isFileDragOver, setIsFileDragOver] = useState(false);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Status & Extra Info State
  const [status, setStatus] = useState<"Active" | "Inactive" | "Draft">("Active");
  const [taxType, setTaxType] = useState("None");
  const [taxRate, setTaxRate] = useState("0");
  const [expiryDate, setExpiryDate] = useState("");
  const [warrantyType, setWarrantyType] = useState("No Warranty");
  const [warrantyPeriod, setWarrantyPeriod] = useState("");

  // Dynamic Variants State
  const [showStarredAttrsOnly, setShowStarredAttrsOnly] = useState(false);
  const [selectedAttributeIds, setSelectedAttributeIds] = useState<string[]>([]);
  const [selectedAttrOptions, setSelectedAttrOptions] = useState<Record<string, string[]>>({});
  const [customColors, setCustomColors] = useState<IProductColorApiItem[]>([]);
  const [customColorName, setCustomColorName] = useState("");
  const [customColorHex, setCustomColorHex] = useState("#111827");
  const [variantRows, setVariantRows] = useState<VariantMatrixRow[]>([]);
  const attrsInitializedRef = useRef(false);

  // SEO Metadata State
  const [focusKeyword, setFocusKeyword] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [metaKeywordsInput, setMetaKeywordsInput] = useState("");
  const [canonicalUrl, setCanonicalUrl] = useState("");
  const [ogTitle, setOgTitle] = useState("");
  const [ogDescription, setOgDescription] = useState("");
  const [ogImage, setOgImage] = useState("");
  const [imageAltText, setImageAltText] = useState("");
  const [noIndex, setNoIndex] = useState(false);

  const editDataLoadedRef = useRef(false);

  // Vendor/branch defaults
  useEffect(() => {
    if (!isEditMode) {
      setSelectedVendorId(
        (prev) => prev || tenantState.vendorId || myVendorId || vendors[0]?._id || ""
      );
      setSelectedBranchId((prev) => prev || tenantState.branchId || "");
    }
  }, [isEditMode, tenantState.vendorId, tenantState.branchId, myVendorId, vendors]);

  // Initialize selected attributes from starred favorites (or first attributes)
  useEffect(() => {
    if (attrsInitializedRef.current || activeAttributes.length === 0) return;
    attrsInitializedRef.current = true;
    const favorites = activeAttributes.filter((a) => a.isFavorite);
    const initialList = favorites.length > 0 ? favorites : activeAttributes.slice(0, 2);
    setSelectedAttributeIds(initialList.map((a) => a._id));
  }, [activeAttributes]);

  // Populate fields in Edit Mode
  useEffect(() => {
    const product = editProductRes?.data;
    if (!isEditMode || !product || editDataLoadedRef.current) return;
    editDataLoadedRef.current = true;

    setProductName(product.name || "");
    setSlug(product.slug || "");
    setIsSlugManuallyEdited(true);
    setSubtitle(product.subtitle || "");
    setSku(product.sku || "");
    setBarcode(product.barcode || "");
    setModel(product.model || "");
    const bId = typeof product.brand === "string" ? product.brand : product.brand?._id || "";
    setBrandId(bId);
    setBrandName(
      product.brandName ||
      (typeof product.brand === "object" ? product.brand?.name || "" : "")
    );
    setCategoryName(product.category || "");
    setCategorySlug(product.categorySlug || "");
    setSubcategoryName(product.subcategory || "");
    setSubcategorySlug(product.subcategorySlug || "");
    setUnit(product.unit || "Piece (pc)");

    const vId = typeof product.vendor === "string" ? product.vendor : product.vendor?._id || "";
    const brId = typeof product.branch === "string" ? product.branch : product.branch?._id || "";
    setSelectedVendorId(vId);
    setSelectedBranchId(brId);

    setShortDescription(product.shortDescription || "");
    setDescription(product.description || "");
    setTagsInput((product.tags || []).join(", "));
    setDetails(product.details || []);
    setFabricCare(product.fabricCare || []);
    setIsNew(Boolean(product.isNew));
    setIsTrending(Boolean(product.isTrending));
    setIsBestSeller(Boolean(product.isBestSeller));
    setIsFeatured(Boolean(product.isFeatured));

    setPurchasePrice(product.purchasePrice ?? "");
    setSalePrice(product.price ?? "");
    setCompareAtPrice(product.compareAtPrice ?? "");
    setQuantity(product.stock ?? 0);
    setAlertQuantity(product.alertQuantity ?? 10);

    const wId =
      typeof product.warehouse === "string" ? product.warehouse : product.warehouse?._id || "";
    if (wId || product.warehouseName) {
      setWarehouseEnabled(true);
      setWarehouseId(wId);
      setWarehouseSection(product.warehouseSection || "");
      setWarehouseSubsection(product.warehouseSubsection || "");
    }

    setGalleryImages(
      (product.images || []).map((url, idx) => ({
        id: `existing-${idx}-${url}`,
        kind: "existing",
        url,
      }))
    );
    setStatus(product.status || "Active");
    setTaxType(product.taxType || "None");
    setTaxRate(String(product.taxRate ?? 0));
    setExpiryDate(product.expiryDate || "");
    setWarrantyType(product.warrantyType || "No Warranty");
    setWarrantyPeriod(product.warrantyPeriod || "");

    // Restore selected colors and sizes into dynamic attribute state
    if (product.colors?.length) {
      setCustomColors(product.colors);
    }
    setVariantRows(
      (product.variants || []).map((v, idx) => ({
        ...v,
        id: `var-edit-${idx}`,
        selected: true,
      }))
    );

    setFocusKeyword(product.focusKeyword || "");
    setMetaTitle(product.metaTitle || "");
    setMetaDescription(product.metaDescription || "");
    setMetaKeywordsInput((product.metaKeywords || []).join(", "));
    setCanonicalUrl(product.canonicalUrl || "");
    setOgTitle(product.ogTitle || "");
    setOgDescription(product.ogDescription || "");
    setOgImage(product.ogImage || "");
    setImageAltText(product.imageAltText || "");
    setNoIndex(Boolean(product.noIndex));
  }, [isEditMode, editProductRes]);

  // Sync saved sizes/colors from Edit product into dynamic attributes once activeAttributes loads
  useEffect(() => {
    const product = editProductRes?.data;
    if (!isEditMode || !product || activeAttributes.length === 0) return;
    const nextMap: Record<string, string[]> = {};
    const matchedIds: string[] = [];

    for (const attr of activeAttributes) {
      if (isColorAttribute(attr) && product.colors?.length) {
        nextMap[attr._id] = product.colors.map((c) => c.name);
        matchedIds.push(attr._id);
      } else if (!isColorAttribute(attr) && product.sizes?.length) {
        const overlapping = (attr.options || []).filter((o) => product.sizes?.includes(o));
        if (overlapping.length > 0) {
          nextMap[attr._id] = overlapping;
          matchedIds.push(attr._id);
        }
      }
    }

    if (matchedIds.length > 0) {
      setSelectedAttributeIds((prev) => Array.from(new Set([...prev, ...matchedIds])));
      setSelectedAttrOptions((prev) => ({ ...nextMap, ...prev }));
    }
  }, [isEditMode, editProductRes, activeAttributes]);

  const handleProductNameChange = (value: string) => {
    setProductName(value);
    if (!isSlugManuallyEdited) {
      setSlug(slugify(value));
    }
  };

  const filteredSubcategories = useMemo(() => {
    if (!categoryName) return subcategories;
    const matchedCat = categories.find(
      (c) => c.name.toLowerCase() === categoryName.toLowerCase() || c.slug === categorySlug
    );
    return subcategories.filter((sub) => {
      const parentObj = typeof sub.category === "object" ? sub.category : undefined;
      if (matchedCat && parentObj?._id) {
        return parentObj._id === matchedCat._id;
      }
      if (parentObj?.name) {
        return parentObj.name.toLowerCase() === categoryName.toLowerCase();
      }
      return true;
    });
  }, [subcategories, categories, categoryName, categorySlug]);

  const scopedBranches = useMemo(() => {
    const vId = selectedVendorId || tenantState.vendorId || myVendorId;
    if (!vId) return branches;
    return branches.filter((b) => {
      const bv = typeof b.vendor === "string" ? b.vendor : b.vendor?._id;
      return bv === vId;
    });
  }, [branches, selectedVendorId, tenantState.vendorId, myVendorId]);

  const numPurchase = Number(purchasePrice) || 0;
  const numSale = Number(salePrice) || 0;
  const numCompare = Number(compareAtPrice) || 0;
  const numQty = Number(quantity) || 0;
  const numAlert = Number(alertQuantity) || 10;

  const computedStockStatus = useMemo(() => {
    if (numQty <= 0) return "No Stock";
    if (numQty <= numAlert) return "Low Stock";
    return "In Stock";
  }, [numQty, numAlert]);

  const discountPercentage = useMemo(() => {
    if (numCompare > numSale && numSale > 0) {
      return Math.round(((numCompare - numSale) / numCompare) * 100);
    }
    return 0;
  }, [numCompare, numSale]);

  const profitMargin = useMemo(() => {
    if (numSale <= 0 || numPurchase <= 0) return null;
    const profit = numSale - numPurchase;
    const marginPct = ((profit / numSale) * 100).toFixed(1);
    return { profit, marginPct, isPositive: profit >= 0 };
  }, [numSale, numPurchase]);

  // Image Gallery Handlers (Drag & Drop Upload + Drag-to-Reorder)
  const addIncomingImageFiles = (rawFiles: File[]) => {
    const validImages = rawFiles.filter((f) => f.type.startsWith("image/"));
    if (validImages.length < rawFiles.length) {
      toast.warning("Only image files (PNG, JPG, WEBP, GIF) are accepted.");
    }
    if (validImages.length === 0) return;

    const remainingSlots = Math.max(0, 10 - galleryImages.length);
    if (remainingSlots <= 0) {
      toast.warning("Maximum 10 product images allowed.");
      return;
    }

    const accepted = validImages.slice(0, remainingSlots);
    if (validImages.length > remainingSlots) {
      toast.warning(`Only ${remainingSlots} more image(s) allowed (max 10).`);
    }

    const newItems: GalleryMediaItem[] = accepted.map((file, idx) => ({
      id: `pending-${Date.now()}-${idx}-${file.name}`,
      kind: "pending",
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setGalleryImages((prev) => [...prev, ...newItems]);
  };

  const handleAddFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      addIncomingImageFiles(files);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleUploadDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsFileDragOver(false);
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length > 0) {
      addIncomingImageFiles(files);
    }
  };

  const handleRemoveGalleryImage = (item: GalleryMediaItem) => {
    if (item.kind === "existing") {
      setImagesToDelete((prev) => [...prev, item.url]);
    } else {
      URL.revokeObjectURL(item.previewUrl);
    }
    setGalleryImages((prev) => prev.filter((g) => g.id !== item.id));
  };

  const handleReorderGallery = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    setGalleryImages((prev) => {
      if (fromIndex >= prev.length || toIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  // Rebuild Variant Stock Matrix across all selected attributes + custom colors
  const rebuildVariantMatrix = (
    attrIds: string[],
    optionsMap: Record<string, string[]>,
    extraColors: IProductColorApiItem[]
  ) => {
    const dimensions: string[][] = [];

    for (const id of attrIds) {
      const attr = activeAttributes.find((a) => a._id === id);
      if (!attr) continue;
      const chosen = optionsMap[id] || [];
      if (chosen.length > 0) {
        dimensions.push(chosen);
      }
    }

    // Include custom colors if no color attribute has selections
    const hasColorAttrSelected = attrIds.some((id) => {
      const attr = activeAttributes.find((a) => a._id === id);
      return attr && isColorAttribute(attr) && (optionsMap[id]?.length || 0) > 0;
    });
    if (!hasColorAttrSelected && extraColors.length > 0) {
      dimensions.push(extraColors.map((c) => c.name));
    }

    if (dimensions.length === 0) {
      setVariantRows([]);
      return;
    }

    const cartesian = dimensions.reduce<string[]>(
      (acc, curr) => {
        if (acc.length === 0) return curr;
        const combos: string[] = [];
        for (const prefix of acc) {
          for (const item of curr) {
            combos.push(`${prefix} / ${item}`);
          }
        }
        return combos;
      },
      []
    );

    setVariantRows((prev) =>
      cartesian.map((optionName, idx) => {
        const existing = prev.find((r) => r.optionName === optionName);
        return (
          existing || {
            id: `var-${Date.now()}-${idx}`,
            optionName,
            sku: `${sku}-${optionName.replace(/[^A-Za-z0-9]/g, "").toUpperCase()}`,
            purchasePrice: numPurchase,
            salePrice: numSale,
            quantity: Math.max(1, Math.floor(numQty / Math.max(1, cartesian.length))),
            selected: true,
          }
        );
      })
    );
  };

  const handleToggleAttribute = (attrId: string) => {
    const nextIds = selectedAttributeIds.includes(attrId)
      ? selectedAttributeIds.filter((id) => id !== attrId)
      : [...selectedAttributeIds, attrId];
    setSelectedAttributeIds(nextIds);
    rebuildVariantMatrix(nextIds, selectedAttrOptions, customColors);
  };

  const handleToggleAttrOption = (attrId: string, optionValue: string) => {
    const current = selectedAttrOptions[attrId] || [];
    const nextOpts = current.includes(optionValue)
      ? current.filter((o) => o !== optionValue)
      : [...current, optionValue];
    const nextMap = { ...selectedAttrOptions, [attrId]: nextOpts };
    setSelectedAttrOptions(nextMap);
    rebuildVariantMatrix(selectedAttributeIds, nextMap, customColors);
  };

  const handleToggleFavoriteAttribute = async (attr: IVariantApiItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canEditVariants) return;
    const nextFav = !attr.isFavorite;
    try {
      await updateVariantPreset({
        variantId: attr._id,
        variantInfo: { isFavorite: nextFav },
      }).unwrap();
      toast.success(
        nextFav
          ? `Starred "${attr.name}" in Create Product`
          : `Removed "${attr.name}" from favorites`
      );
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update favorite."));
    }
  };

  const handleAddCustomColor = () => {
    const trimmed = customColorName.trim();
    if (!trimmed) return;
    if (customColors.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.error("Color already added");
      return;
    }
    const nextColors = [...customColors, { name: trimmed, hex: customColorHex }];
    setCustomColors(nextColors);
    rebuildVariantMatrix(selectedAttributeIds, selectedAttrOptions, nextColors);
    setCustomColorName("");
  };

  const handleRemoveCustomColor = (name: string) => {
    const nextColors = customColors.filter((c) => c.name.toLowerCase() !== name.toLowerCase());
    setCustomColors(nextColors);
    rebuildVariantMatrix(selectedAttributeIds, selectedAttrOptions, nextColors);
  };

  const syncVariantStock = () => {
    const activeRows = variantRows.filter((r) => r.selected);
    const sum = activeRows.reduce((acc, r) => acc + (Number(r.quantity) || 0), 0);
    setQuantity(sum);
    toast.success(`Synced total stock to ${sum} units`);
  };

  // Dynamic Preset Loaders & Star Saver for Specifications / Fabric Care
  const handleLoadStarredSpecs = () => {
    const starred = allSpecPresetLines.filter((l) => l.isFavorite);
    const source = starred.length > 0 ? starred : allSpecPresetLines;
    if (source.length === 0) {
      toast.info("No saved Specifications yet. Add lines below or create presets in Variants & Units.");
      return;
    }
    const nextTexts = source.map((s) => s.text);
    setDetails((prev) => Array.from(new Set([...prev, ...nextTexts])));
    toast.success(`Loaded ${nextTexts.length} specification preset(s)`);
  };

  const handleLoadStarredCare = () => {
    const starred = allCarePresetLines.filter((l) => l.isFavorite);
    const source = starred.length > 0 ? starred : allCarePresetLines;
    if (source.length === 0) {
      toast.info("No saved Fabric & Care presets yet. Add lines below or create presets in Variants & Units.");
      return;
    }
    const nextTexts = source.map((s) => s.text);
    setFabricCare((prev) => Array.from(new Set([...prev, ...nextTexts])));
    toast.success(`Loaded ${nextTexts.length} fabric care preset(s)`);
  };

  const handleStarPresetLine = async (type: TVariantType, lineText: string) => {
    const trimmed = lineText.trim();
    if (!trimmed) return;

    const existingList = type === "Specification" ? specPresetGroups : carePresetGroups;
    // Check if an exact single-item preset exists, or add to a starred "Starred Quick Presets" group
    const existingGroup = existingList.find((g) => g.isFavorite) || existingList[0];

    try {
      if (existingGroup) {
        const alreadyHas = existingGroup.options?.includes(trimmed);
        if (alreadyHas && existingGroup.isFavorite) {
          toast.info("Already starred as a preset");
          return;
        }
        const nextOptions = Array.from(new Set([...(existingGroup.options || []), trimmed]));
        await updateVariantPreset({
          variantId: existingGroup._id,
          variantInfo: { options: nextOptions, isFavorite: true },
        }).unwrap();
      } else {
        await createVariantPreset({
          name: type === "Specification" ? "Starred Product Specifications" : "Starred Fabric & Care",
          type,
          options: [trimmed],
          isFavorite: true,
          status: "Active",
          ...(isSuperAdmin && (selectedVendorId || tenantState.vendorId)
            ? { vendor: selectedVendorId || tenantState.vendorId }
            : {}),
        }).unwrap();
      }
      toast.success(`Starred "${trimmed}" for future products`);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to star preset."));
    }
  };

  // Auto-Generate SEO Metadata
  const handleAutoGenerateSeo = () => {
    if (!productName.trim()) {
      toast.error("Enter a Product Name first to generate SEO metadata.");
      return;
    }
    const cleanName = productName.trim();
    const effectiveBrand = brandName || "ARVYNO";
    const effectiveCategory = categoryName || "Streetwear";
    const keyword =
      focusKeyword.trim() ||
      `${cleanName.toLowerCase()} ${effectiveCategory.toLowerCase()}`;

    const generatedTitle = `${cleanName}${effectiveBrand ? ` | ${effectiveBrand}` : ""}`.slice(
      0,
      60
    );
    const priceSnippet = numSale > 0 ? `Only ৳${numSale.toLocaleString()}. ` : "";
    const subSnippet = subtitle
      ? `${subtitle}. `
      : shortDescription
        ? `${shortDescription} `
        : "";
    const generatedDesc =
      `Shop ${cleanName} in ${effectiveCategory} at ${effectiveBrand}. ${subSnippet}${priceSnippet}Cash on delivery nationwide across Bangladesh.`.slice(
        0,
        160
      );

    const kwSet = new Set(
      [
        cleanName,
        effectiveCategory,
        subcategoryName,
        effectiveBrand,
        ...tagsInput.split(",").map((t) => t.trim()),
        "Bangladesh fashion",
        "Cash on Delivery",
      ].filter(Boolean)
    );

    setFocusKeyword(keyword);
    setMetaTitle(generatedTitle);
    setMetaDescription(generatedDesc);
    setMetaKeywordsInput(Array.from(kwSet).join(", "));
    setOgTitle(generatedTitle);
    setOgDescription(generatedDesc);
    setImageAltText(`${cleanName} - ${effectiveCategory} by ${effectiveBrand}`);
    toast.success("SEO metadata auto-generated");
  };

  const seoScore = useMemo(() => {
    let score = 0;
    const effectiveTitle = metaTitle || productName;
    const effectiveDesc = metaDescription || shortDescription || description;
    if (effectiveTitle.length >= 25 && effectiveTitle.length <= 65) score += 25;
    else if (effectiveTitle.length > 0) score += 10;

    if (effectiveDesc.length >= 90 && effectiveDesc.length <= 165) score += 25;
    else if (effectiveDesc.length > 20) score += 10;

    if (focusKeyword.trim()) score += 15;
    if (metaKeywordsInput.trim()) score += 15;
    if (slug.trim()) score += 10;
    if (imageAltText.trim()) score += 10;
    return score;
  }, [
    metaTitle,
    productName,
    metaDescription,
    shortDescription,
    description,
    focusKeyword,
    metaKeywordsInput,
    slug,
    imageAltText,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) {
      toast.error("Please enter a product name.");
      return;
    }
    if (!categoryName.trim()) {
      toast.error("Please select a category.");
      return;
    }
    if (salePrice === "" || Number(salePrice) < 0) {
      toast.error("Please enter a valid sale price.");
      return;
    }

    const effectiveVendor =
      selectedVendorId || tenantState.vendorId || myVendorId || "";
    if (!isEditMode && isSuperAdmin && !effectiveVendor) {
      toast.error("Please select a Company / Vendor for this product.");
      return;
    }

    // Collect derived colors & sizes from dynamic attribute selections + custom colors
    const derivedColorsMap = new Map<string, IProductColorApiItem>();
    const derivedSizesSet = new Set<string>();

    for (const id of selectedAttributeIds) {
      const attr = activeAttributes.find((a) => a._id === id);
      if (!attr) continue;
      const chosen = selectedAttrOptions[id] || [];
      if (isColorAttribute(attr)) {
        for (const cName of chosen) {
          derivedColorsMap.set(cName.toLowerCase(), {
            name: cName,
            hex: resolveColorHex(cName),
          });
        }
      } else {
        for (const sVal of chosen) {
          derivedSizesSet.add(sVal);
        }
      }
    }

    for (const col of customColors) {
      derivedColorsMap.set(col.name.toLowerCase(), col);
    }

    const imageOrder: string[] = [];
    const filesToUpload: File[] = [];
    let pendingFileCounter = 0;

    for (const item of galleryImages) {
      if (item.kind === "existing") {
        imageOrder.push(`existing:${item.url}`);
      } else {
        imageOrder.push(`file:${pendingFileCounter}`);
        filesToUpload.push(item.file);
        pendingFileCounter += 1;
      }
    }

    const firstExistingUrl = galleryImages.find((g) => g.kind === "existing")?.url || "";

    const cleanFinalSlug = slugify(slug) || slugify(productName);
    const selectedWarehouseObj = warehouses.find((w) => w._id === warehouseId);

    const payload: Record<string, unknown> = {
      name: productName.trim(),
      slug: cleanFinalSlug,
      subtitle: subtitle.trim(),
      sku: sku.trim(),
      barcode: barcode.trim() || sku.trim(),
      model: model.trim(),
      category: categoryName.trim(),
      categorySlug: categorySlug || slugify(categoryName),
      subcategory: subcategoryName.trim(),
      subcategorySlug: subcategorySlug || (subcategoryName ? slugify(subcategoryName) : ""),
      brand: brandId || "",
      brandName: brandName.trim(),
      unit: unit.trim(),
      warehouse: warehouseEnabled ? warehouseId || "" : "",
      warehouseName: warehouseEnabled ? selectedWarehouseObj?.name || "" : "",
      warehouseSection: warehouseEnabled ? warehouseSection : "",
      warehouseSubsection: warehouseEnabled ? warehouseSubsection : "",
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      price: Number(salePrice) || 0,
      purchasePrice: Number(purchasePrice) || 0,
      ...(compareAtPrice !== "" ? { compareAtPrice: Number(compareAtPrice) } : {}),
      stock: Number(quantity) || 0,
      alertQuantity: Number(alertQuantity) || 10,
      status,
      taxType,
      taxRate: Number(taxRate) || 0,
      expiryDate,
      warrantyType,
      warrantyPeriod,
      colors: Array.from(derivedColorsMap.values()),
      sizes: Array.from(derivedSizesSet),
      variants: variantRows
        .filter((r) => r.selected)
        .map((r) => ({
          optionName: r.optionName,
          sku: r.sku,
          purchasePrice: Number(r.purchasePrice) || 0,
          salePrice: Number(r.salePrice) || 0,
          quantity: Number(r.quantity) || 0,
        })),
      tags: tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      details,
      fabricCare,
      isNew,
      isTrending,
      isBestSeller,
      isFeatured,
      focusKeyword: focusKeyword.trim(),
      metaTitle: (metaTitle || productName).trim(),
      metaDescription: (metaDescription || shortDescription || description).trim(),
      metaKeywords: metaKeywordsInput
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      canonicalUrl: canonicalUrl.trim(),
      ogTitle: (ogTitle || metaTitle || productName).trim(),
      ogDescription: (ogDescription || metaDescription || shortDescription).trim(),
      ogImage: ogImage.trim() || firstExistingUrl,
      imageAltText: (imageAltText || productName).trim(),
      noIndex,
      imageOrder,
      ...(selectedBranchId ? { branch: selectedBranchId } : {}),
      ...(isEditMode && imagesToDelete.length > 0 ? { deleteImages: imagesToDelete } : {}),
    };

    if (!isEditMode && effectiveVendor) {
      payload.vendor = effectiveVendor;
    }

    const formData = new FormData();
    formData.append("data", JSON.stringify(payload));
    for (const file of filesToUpload) {
      formData.append("files", file);
    }

    try {
      if (isEditMode && editProductId) {
        await updateProduct({
          productId: editProductId,
          productInfo: formData,
        }).unwrap();
        toast.success(`Product "${productName.trim()}" updated successfully`);
      } else {
        await addProduct(formData).unwrap();
        toast.success(`Product "${productName.trim()}" created successfully`);
      }
      navigate("/inventory/products");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save product."));
    }
  };

  if (isEditMode && isLoadingEdit) {
    return (
      <div className="py-20 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading product details...
      </div>
    );
  }

  const visibleAttributes = showStarredAttrsOnly
    ? activeAttributes.filter((a) => a.isFavorite)
    : activeAttributes;

  const isSubmitting = isCreating || isUpdating;

  return (
    <div className="space-y-6 pb-16">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 block">
            {isEditMode ? "Update Catalog Item" : "Product Catalog & Storefront"}
          </span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {isEditMode ? `Edit: ${productName || "Product"}` : "Create Product"}
          </h1>
        </div>

        <Link
          to="/inventory/products"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 rounded-md transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to list
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* LEFT 2 COLUMNS */}
          <div className="lg:col-span-2 space-y-6">
            {/* 1. Basic Information */}
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Basic Information
                </h2>
                <span className="text-[11px] font-mono text-slate-400">
                  {new Date().toLocaleDateString("en-GB")}
                </span>
              </div>

              {!isEditMode && isSuperAdmin && !tenantState.vendorId && vendors.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Company / Vendor <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={selectedVendorId}
                    onChange={(e) => {
                      setSelectedVendorId(e.target.value);
                      setSelectedBranchId("");
                    }}
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  >
                    <option value="">Select Company / Vendor</option>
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
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Product Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={productName}
                    onChange={(e) => handleProductNameChange(e.target.value)}
                    placeholder="e.g. Oversize T-Shirt / Leather Belt / Classic Watch"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500/50"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      SKU <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSku(Math.floor(100000 + Math.random() * 900000).toString())
                      }
                      className="text-[11px] text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Generate
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="223879"
                    className="w-full px-3.5 py-2 text-xs font-mono bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      URL Slug (Editable SEO Handle)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSlugManuallyEdited(false);
                        setSlug(slugify(productName));
                      }}
                      className="text-[11px] text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Auto-Generate
                    </button>
                  </div>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setIsSlugManuallyEdited(true);
                      setSlug(sanitizeSlugTyping(e.target.value));
                    }}
                    onBlur={() => setSlug((prev) => slugify(prev))}
                    placeholder="premium-oversize-t-shirt-i-see-u"
                    className="w-full px-3.5 py-2 text-xs font-mono bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Storefront Subtitle
                  </label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="e.g. Water Resistant | Stainless Steel | Genuine Leather"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Brand
                  </label>
                  <select
                    value={brandId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBrandId(val);
                      const found = brands.find((b) => b._id === val);
                      setBrandName(found?.name || "");
                    }}
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  >
                    <option value="">Select Brand</option>
                    {brands.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Measurement Unit
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  >
                    {unitOptions.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={categoryName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCategoryName(val);
                      const matched = categories.find((c) => c.name === val);
                      setCategorySlug(matched?.slug || slugify(val));
                      setSubcategoryName("");
                      setSubcategorySlug("");
                    }}
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Subcategory
                  </label>
                  <select
                    value={subcategoryName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSubcategoryName(val);
                      const matched = filteredSubcategories.find((s) => s.name === val);
                      setSubcategorySlug(matched?.slug || slugify(val));
                    }}
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  >
                    <option value="">Select Subcategory</option>
                    {filteredSubcategories.map((sub) => (
                      <option key={sub._id} value={sub.name}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Model / Collection Code
                  </label>
                  <input
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="e.g. SKYLINE-R34-2026"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>

                {scopedBranches.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Branch (Optional)
                    </label>
                    <select
                      value={selectedBranchId}
                      onChange={(e) => setSelectedBranchId(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                    >
                      <option value="">All Branches / Company Catalog</option>
                      {scopedBranches.map((b) => (
                        <option key={b._id} value={b._id}>
                          {b.branchName} ({b.branchCode})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Dynamic Descriptions, Specifications & Care / Usage */}
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs p-5 sm:p-6 space-y-4">
              <div className="pb-3 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Description, Specifications &amp; Care / Usage
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Works for apparel, shoes, watches, mobiles, belts, wallets &amp; more — manage presets in{" "}
                    <Link to="/inventory/units" className="text-teal-600 hover:underline">
                      Variants &amp; Presets
                    </Link>
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Concise highlight summary shown beside price on product page..."
                  className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Product Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detailed product story, key highlights, sizing/dimensions, and delivery notes..."
                  className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                />
              </div>

              {/* Dynamic Specifications List (Simplified) */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Product Specifications
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {specPresetGroups.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => {
                          const group = specPresetGroups.find((g) => g._id === e.target.value);
                          if (!group) return;
                          const lines = group.options?.length ? group.options : [group.name];
                          setDetails((prev) => Array.from(new Set([...prev, ...lines])));
                          toast.success(`Loaded "${group.name}" specs`);
                        }}
                        className="px-2.5 py-1 text-[11px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <option value="">Load preset group...</option>
                        {specPresetGroups.map((g) => (
                          <option key={g._id} value={g._id}>
                            {g.isFavorite ? "★ " : ""}
                            {g.name} ({g.options?.length || 1})
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={handleLoadStarredSpecs}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                      Load Starred
                    </button>
                    {allSpecPresetLines.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowAllSpecPresets(!showAllSpecPresets)}
                        className="px-2 py-0.5 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {showAllSpecPresets ? "Hide All" : `Show All (${allSpecPresetLines.length})`}
                      </button>
                    )}
                  </div>
                </div>

                {showAllSpecPresets && allSpecPresetLines.length > 0 && (
                  <div className="p-2.5 rounded-md bg-slate-50/70 dark:bg-[#12141c] border border-slate-200/80 dark:border-slate-800 flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
                    {allSpecPresetLines.map((preset) => {
                      const active = details.includes(preset.text);
                      return (
                        <button
                          key={preset.text}
                          type="button"
                          onClick={() =>
                            setDetails((prev) =>
                              active
                                ? prev.filter((d) => d !== preset.text)
                                : [...prev, preset.text]
                            )
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] border transition cursor-pointer ${active
                            ? "bg-teal-50 border-teal-500 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300 font-semibold"
                            : "bg-white dark:bg-[#181b24] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400"
                            }`}
                        >
                          {preset.isFavorite && (
                            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500 shrink-0" />
                          )}
                          <span className="truncate max-w-[260px]">{preset.text}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newDetailLine}
                    onChange={(e) => setNewDetailLine(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newDetailLine.trim()) {
                        e.preventDefault();
                        setDetails((prev) => [...prev, newDetailLine.trim()]);
                        setNewDetailLine("");
                      }
                    }}
                    placeholder="e.g. Material: 100% Genuine Leather / Stainless Steel / 220+ GSM Cotton"
                    className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newDetailLine.trim()) return;
                      setDetails((prev) => [...prev, newDetailLine.trim()]);
                      setNewDetailLine("");
                    }}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 rounded-md cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {details.length > 0 && (
                  <ul className="space-y-1.5 mt-2">
                    {details.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 rounded bg-slate-50 dark:bg-[#12141c] border border-slate-200/70 dark:border-slate-800 text-xs"
                      >
                        <span className="text-slate-700 dark:text-slate-200 flex-1">• {item}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStarPresetLine("Specification", item)}
                            title="Star & save as preset for future products"
                            className="p-1 rounded hover:bg-amber-50 dark:hover:bg-amber-950/30 text-amber-500 cursor-pointer"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${allSpecPresetLines.some((p) => p.text === item && p.isFavorite)
                                ? "fill-amber-400"
                                : ""
                                }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDetails((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Dynamic Care, Usage & Package Notes (Simplified) */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Care, Usage &amp; Package Notes
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {carePresetGroups.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => {
                          const group = carePresetGroups.find((g) => g._id === e.target.value);
                          if (!group) return;
                          const lines = group.options?.length ? group.options : [group.name];
                          setFabricCare((prev) => Array.from(new Set([...prev, ...lines])));
                          toast.success(`Loaded "${group.name}" notes`);
                        }}
                        className="px-2.5 py-1 text-[11px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <option value="">Load preset group...</option>
                        {carePresetGroups.map((g) => (
                          <option key={g._id} value={g._id}>
                            {g.isFavorite ? "★ " : ""}
                            {g.name} ({g.options?.length || 1})
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={handleLoadStarredCare}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                      Load Starred
                    </button>
                    {allCarePresetLines.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowAllCarePresets(!showAllCarePresets)}
                        className="px-2 py-0.5 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {showAllCarePresets ? "Hide All" : `Show All (${allCarePresetLines.length})`}
                      </button>
                    )}
                  </div>
                </div>

                {showAllCarePresets && allCarePresetLines.length > 0 && (
                  <div className="p-2.5 rounded-md bg-slate-50/70 dark:bg-[#12141c] border border-slate-200/80 dark:border-slate-800 flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
                    {allCarePresetLines.map((preset) => {
                      const active = fabricCare.includes(preset.text);
                      return (
                        <button
                          key={preset.text}
                          type="button"
                          onClick={() =>
                            setFabricCare((prev) =>
                              active
                                ? prev.filter((d) => d !== preset.text)
                                : [...prev, preset.text]
                            )
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] border transition cursor-pointer ${active
                            ? "bg-teal-50 border-teal-500 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300 font-semibold"
                            : "bg-white dark:bg-[#181b24] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-400"
                            }`}
                        >
                          {preset.isFavorite && (
                            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500 shrink-0" />
                          )}
                          <span className="truncate max-w-[260px]">{preset.text}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCareLine}
                    onChange={(e) => setNewCareLine(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newCareLine.trim()) {
                        e.preventDefault();
                        setFabricCare((prev) => [...prev, newCareLine.trim()]);
                        setNewCareLine("");
                      }
                    }}
                    placeholder="e.g. Water-resistant 5ATM / Machine wash cold / Includes box & warranty card"
                    className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCareLine.trim()) return;
                      setFabricCare((prev) => [...prev, newCareLine.trim()]);
                      setNewCareLine("");
                    }}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 rounded-md cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {fabricCare.length > 0 && (
                  <ul className="space-y-1.5 mt-2">
                    {fabricCare.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 rounded bg-slate-50 dark:bg-[#12141c] border border-slate-200/70 dark:border-slate-800 text-xs"
                      >
                        <span className="text-slate-700 dark:text-slate-200 flex-1">• {item}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStarPresetLine("FabricCare", item)}
                            title="Star & save as preset for future products"
                            className="p-1 rounded hover:bg-amber-50 dark:hover:bg-amber-950/30 text-amber-500 cursor-pointer"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${allCarePresetLines.some((p) => p.text === item && p.isFavorite)
                                ? "fill-amber-400"
                                : ""
                                }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setFabricCare((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Product Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="Waterproof, Genuine Leather, 220+ GSM, Gift Box, Unisex"
                  className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* 3. Pricing & Inventory */}
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Pricing & Inventory
                </h2>
                {discountPercentage > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                    Storefront Badge: Save {discountPercentage}%
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Purchase Price (৳)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={purchasePrice}
                    onChange={(e) =>
                      setPurchasePrice(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    placeholder="350"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Sale Price (৳) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={salePrice}
                    onChange={(e) =>
                      setSalePrice(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    placeholder="599"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Compare At Price (৳)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={compareAtPrice}
                    onChange={(e) =>
                      setCompareAtPrice(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    placeholder="899"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Quantity (Initial Stock)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Stock Status:</span>
                    {computedStockStatus === "In Stock" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" /> In Stock
                      </span>
                    )}
                    {computedStockStatus === "Low Stock" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
                        <AlertTriangle className="w-3 h-3" /> Low Stock
                      </span>
                    )}
                    {computedStockStatus === "No Stock" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
                        <PackageX className="w-3 h-3" /> No Stock
                      </span>
                    )}
                  </div>
                </div>
                <input
                  type="number"
                  min="0"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value) || 0)}
                  className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                />
              </div>

              <div className="p-3 bg-slate-50 dark:bg-[#12141c] rounded-md border border-slate-200/70 dark:border-slate-800/70 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-[11px] text-slate-400 block">Total Quantity</span>
                  <span className="font-bold text-slate-900 dark:text-white">{numQty} units</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Valuation (Cost)</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    ৳{(numQty * numPurchase).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Retail Potential</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    ৳{(numQty * numSale).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Gross Profit Margin</span>
                  {profitMargin ? (
                    <span
                      className={`font-bold inline-flex items-center gap-1 ${profitMargin.isPositive
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                        }`}
                    >
                      <TrendingUp className="w-3 h-3" />
                      {profitMargin.marginPct}% (৳{profitMargin.profit.toFixed(0)})
                    </span>
                  ) : (
                    <span className="text-slate-400">Set prices</span>
                  )}
                </div>
              </div>
            </div>

            {/* 4. Warehouse Selection */}
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs p-5 sm:p-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80 mb-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <WarehouseIcon className="w-4 h-4 text-slate-400" />
                  <span>Warehouse Selection</span>
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWarehouseEnabled(!warehouseEnabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${warehouseEnabled
                      ? "bg-[#1e2530] dark:bg-[#0c6760]"
                      : "bg-slate-200 dark:bg-slate-700"
                      }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${warehouseEnabled ? "translate-x-5" : "translate-x-0"
                        }`}
                    />
                  </button>
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-primary dark:text-primary uppercase">
                    Optional
                  </span>
                </div>
              </div>

              {warehouseEnabled ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Warehouse
                    </label>
                    <select
                      value={warehouseId}
                      onChange={(e) => setWarehouseId(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                    >
                      <option value="">Select Warehouse</option>
                      {warehouses.map((wh) => (
                        <option key={wh._id} value={wh._id}>
                          {wh.name} ({wh.warehouseCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Section
                    </label>
                    <input
                      type="text"
                      value={warehouseSection}
                      onChange={(e) => setWarehouseSection(e.target.value)}
                      placeholder="e.g. Section A (Apparel)"
                      className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Sub section
                    </label>
                    <input
                      type="text"
                      value={warehouseSubsection}
                      onChange={(e) => setWarehouseSubsection(e.target.value)}
                      placeholder="e.g. Rack A-01"
                      className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  Toggle to assign a warehouse depot, section, and rack aisle for this stock.
                </p>
              )}
            </div>

            {/* 5. Dynamic Variants, Options & Variant Stock */}
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs p-5 sm:p-6 space-y-5">
              <div className="pb-3 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-slate-400" />
                    <span>Variants, Options &amp; Stock</span>
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Dynamic from{" "}
                    <Link to="/inventory/units" className="text-teal-600 hover:underline">
                      Variants &amp; Units
                    </Link>{" "}
                    (Apparel Sizes, Shoe Sizes, Watch Strap/Dial, Storage, Color, Belt Length, etc.)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowStarredAttrsOnly(!showStarredAttrsOnly)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${showStarredAttrsOnly
                    ? "bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                >
                  <Star
                    className={`w-3 h-3 ${showStarredAttrsOnly ? "fill-amber-400 text-amber-500" : ""
                      }`}
                  />
                  {showStarredAttrsOnly ? "Showing Starred Only" : "Showing All"}
                </button>
              </div>

              {/* Dynamic Attribute Selector Pills */}
              {visibleAttributes.length === 0 ? (
                <div className="p-4 rounded-md border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-400 text-center">
                  No matching variant attributes found.{" "}
                  <Link to="/inventory/units" className="text-teal-600 font-semibold hover:underline">
                    Create Attributes in Variants & Units →
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Select Variant Attributes to Show
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {visibleAttributes.map((attr) => {
                        const checked = selectedAttributeIds.includes(attr._id);
                        return (
                          <div
                            key={attr._id}
                            className={`inline-flex items-center rounded-md border text-xs transition ${checked
                              ? "bg-teal-50/70 dark:bg-teal-950/40 border-teal-500 text-teal-800 dark:text-teal-200 font-semibold"
                              : "bg-white dark:bg-[#12141c] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                              }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleAttribute(attr._id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 cursor-pointer"
                            >
                              {checked && <Check className="w-3 h-3" />}
                              <span>{attr.name}</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleToggleFavoriteAttribute(attr, e)}
                              title={
                                attr.isFavorite
                                  ? "Starred favorite (click to unstar)"
                                  : "Star favorite for Create Product"
                              }
                              className="pr-2.5 pl-1 py-1.5 hover:text-amber-500 cursor-pointer"
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${attr.isFavorite
                                  ? "fill-amber-400 text-amber-500"
                                  : "text-slate-300 dark:text-slate-600"
                                  }`}
                              />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Render options dynamically for each selected attribute */}
                  {selectedAttributeIds.map((attrId) => {
                    const attr = activeAttributes.find((a) => a._id === attrId);
                    if (!attr) return null;
                    const chosen = selectedAttrOptions[attrId] || [];
                    const isColor = isColorAttribute(attr);

                    return (
                      <div key={attr._id} className="space-y-2">
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {attr.name} Options
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {(attr.options || []).map((opt) => {
                            const active = chosen.includes(opt);
                            const hex = isColor ? resolveColorHex(opt) : undefined;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => handleToggleAttrOption(attr._id, opt)}
                                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold border transition cursor-pointer ${active
                                  ? isColor
                                    ? "bg-teal-50/70 dark:bg-teal-950/40 border-teal-500 text-teal-800 dark:text-teal-200"
                                    : "bg-slate-900 text-white border-slate-900 dark:bg-teal-600 dark:border-teal-600"
                                  : "bg-white dark:bg-[#12141c] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                                  }`}
                              >
                                {isColor && hex && (
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-black/20"
                                    style={{ backgroundColor: hex }}
                                  />
                                )}
                                {!isColor && active && <Check className="w-3 h-3" />}
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                          {(!attr.options || attr.options.length === 0) && (
                            <span className="text-[11px] text-slate-400 italic">
                              No options defined on this attribute yet.
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Extra Custom Color Swatch Adder */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Custom Color Swatches
                </label>
                {customColors.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {customColors.map((col) => (
                      <span
                        key={col.name}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-teal-500 bg-teal-50/60 dark:bg-teal-950/30 text-xs font-medium text-teal-900 dark:text-teal-200"
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/20"
                          style={{ backgroundColor: col.hex }}
                        />
                        {col.name}
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomColor(col.name)}
                          className="text-slate-400 hover:text-rose-500 ml-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="color"
                    value={customColorHex}
                    onChange={(e) => setCustomColorHex(e.target.value)}
                    className="w-8 h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={customColorName}
                    onChange={(e) => setCustomColorName(e.target.value)}
                    placeholder="Custom color (e.g. Mocha Brown)"
                    className="px-3 py-1.5 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomColor}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Color
                  </button>
                </div>
              </div>

              {/* Variant Options Table */}
              {variantRows.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Variant Stock Matrix ({variantRows.length})
                    </span>
                    <button
                      type="button"
                      onClick={syncVariantStock}
                      className="text-[11px] text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Sync Total Stock
                    </button>
                  </div>
                  <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-700">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-[#13161f] border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300">
                        <tr>
                          <th className="px-3 py-2.5">Use</th>
                          <th className="px-3 py-2.5">Variant</th>
                          <th className="px-3 py-2.5">Purchase (৳)</th>
                          <th className="px-3 py-2.5">Sale (৳)</th>
                          <th className="px-3 py-2.5">Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {variantRows.map((row, idx) => (
                          <tr key={row.id}>
                            <td className="px-3 py-2">
                              <input
                                type="checkbox"
                                checked={row.selected}
                                onChange={(e) => {
                                  const next = [...variantRows];
                                  next[idx] = { ...row, selected: e.target.checked };
                                  setVariantRows(next);
                                }}
                              />
                            </td>
                            <td className="px-3 py-2 font-semibold text-slate-800 dark:text-slate-200">
                              {row.optionName}
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={0}
                                value={row.purchasePrice}
                                onChange={(e) => {
                                  const next = [...variantRows];
                                  next[idx] = {
                                    ...row,
                                    purchasePrice: Number(e.target.value) || 0,
                                  };
                                  setVariantRows(next);
                                }}
                                className="w-24 px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-[#12141c]"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={0}
                                value={row.salePrice}
                                onChange={(e) => {
                                  const next = [...variantRows];
                                  next[idx] = { ...row, salePrice: Number(e.target.value) || 0 };
                                  setVariantRows(next);
                                }}
                                className="w-24 px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-[#12141c]"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={0}
                                value={row.quantity}
                                onChange={(e) => {
                                  const next = [...variantRows];
                                  next[idx] = { ...row, quantity: Number(e.target.value) || 0 };
                                  setVariantRows(next);
                                }}
                                className="w-20 px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-[#12141c]"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* 6. SEO Metadata & Search Preview */}
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Globe className="w-4 h-4 text-teal-600" />
                    <span>SEO Metadata & Search Preview</span>
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Optimize Google ranking, Open Graph social cards, and canonical indexing
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${seoScore >= 80
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                      : seoScore >= 50
                        ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                  >
                    SEO Score: {seoScore}/100
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoGenerateSeo}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-teal-600 hover:bg-teal-700 text-white transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Auto-Generate SEO
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-md bg-slate-50 dark:bg-[#12141c] border border-slate-200/80 dark:border-slate-800 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Search className="w-3 h-3" />
                  <span>Google Search Snippet Preview</span>
                </div>
                <div className="text-[12px] text-emerald-700 dark:text-emerald-400 truncate">
                  {canonicalUrl || `https://www.arvynobd.com/products/${slug || "product-slug"}`}
                </div>
                <div className="text-base font-semibold text-blue-700 dark:text-blue-400 leading-snug truncate">
                  {metaTitle || `${productName || "Product Name"} | ${brandName || "ARVYNO"}`}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {metaDescription ||
                    shortDescription ||
                    description ||
                    "Write a compelling meta description (120–160 chars) to boost click-through rates from Google search."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Focus Keyword
                  </label>
                  <input
                    type="text"
                    value={focusKeyword}
                    onChange={(e) => setFocusKeyword(e.target.value)}
                    placeholder="e.g. oversize graphic t-shirt bangladesh"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Primary Image Alt Text
                  </label>
                  <input
                    type="text"
                    value={imageAltText}
                    onChange={(e) => setImageAltText(e.target.value)}
                    placeholder="e.g. Skyline R34 Oversize Drop Shoulder T-Shirt"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Meta Title
                  </label>
                  <span
                    className={`text-[11px] font-mono ${metaTitle.length > 60
                      ? "text-rose-500"
                      : metaTitle.length >= 30
                        ? "text-emerald-600"
                        : "text-slate-400"
                      }`}
                  >
                    {metaTitle.length} / 60 chars
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={160}
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Recommended: 50–60 characters with focus keyword"
                  className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Meta Description
                  </label>
                  <span
                    className={`text-[11px] font-mono ${metaDescription.length > 160
                      ? "text-rose-500"
                      : metaDescription.length >= 100
                        ? "text-emerald-600"
                        : "text-slate-400"
                      }`}
                  >
                    {metaDescription.length} / 160 chars
                  </span>
                </div>
                <textarea
                  rows={2}
                  maxLength={320}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Recommended: 120–160 characters summarizing product USP, fabric, and delivery"
                  className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Meta Keywords (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={metaKeywordsInput}
                    onChange={(e) => setMetaKeywordsInput(e.target.value)}
                    placeholder="drop shoulder tee, 220 gsm cotton, streetwear bd"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Canonical URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={canonicalUrl}
                    onChange={(e) => setCanonicalUrl(e.target.value)}
                    placeholder={`https://www.arvynobd.com/products/${slug || "slug"}`}
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Open Graph Title (Facebook / WhatsApp)
                  </label>
                  <input
                    type="text"
                    value={ogTitle}
                    onChange={(e) => setOgTitle(e.target.value)}
                    placeholder="Defaults to Meta Title"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Search Engine Visibility
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-[#12141c] cursor-pointer text-xs text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={!noIndex}
                      onChange={(e) => setNoIndex(!e.target.checked)}
                    />
                    <Eye className="w-3.5 h-3.5 text-teal-600" />
                    <span>{noIndex ? "Hidden (noindex)" : "Indexed (index, follow)"}</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">
            {/* 1. Multi-Image Cloudinary Gallery (Drag & Drop Upload + Drag-to-Reorder) */}
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Media Gallery
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Drag &amp; drop files to upload, drag thumbnails to reorder
                  </p>
                </div>
                <span className="text-[11px] text-slate-400">
                  {galleryImages.length}/10 images
                </span>
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (Array.from(e.dataTransfer.types || []).includes("Files")) {
                    setIsFileDragOver(true);
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (
                    !isFileDragOver &&
                    Array.from(e.dataTransfer.types || []).includes("Files")
                  ) {
                    setIsFileDragOver(true);
                  }
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsFileDragOver(false);
                }}
                onDrop={handleUploadDrop}
                className={`border-2 border-dashed rounded-md p-5 text-center cursor-pointer transition ${
                  isFileDragOver
                    ? "border-teal-500 bg-teal-50/60 dark:bg-teal-950/40 scale-[1.01]"
                    : "border-slate-300 dark:border-slate-700 hover:border-teal-500 hover:bg-teal-50/30 dark:hover:bg-teal-950/20"
                }`}
              >
                <ImagePlus
                  className={`w-7 h-7 mx-auto mb-2 ${
                    isFileDragOver ? "text-teal-600" : "text-slate-400"
                  }`}
                />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {isFileDragOver
                    ? "Drop product photos here"
                    : "Drag & Drop or Click to Upload Photos"}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Multiple PNG, JPG, WEBP • Cloudinary (<code className="font-mono">erp/products</code>)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleAddFiles}
                  className="hidden"
                />
              </div>

              {galleryImages.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Drag any image to change serial order (#1 is Main)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {galleryImages.map((img, index) => {
                      const src = img.kind === "existing" ? img.url : img.previewUrl;
                      const isDragging = draggedIdx === index;
                      const isDropTarget = dragOverIdx === index && draggedIdx !== index;

                      return (
                        <div
                          key={img.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedIdx(index);
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/plain", String(index));
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                            if (dragOverIdx !== index) setDragOverIdx(index);
                          }}
                          onDragLeave={() => {
                            if (dragOverIdx === index) setDragOverIdx(null);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const sourceIdx =
                              draggedIdx !== null
                                ? draggedIdx
                                : Number(e.dataTransfer.getData("text/plain"));
                            if (!Number.isNaN(sourceIdx)) {
                              handleReorderGallery(sourceIdx, index);
                            }
                            setDraggedIdx(null);
                            setDragOverIdx(null);
                          }}
                          onDragEnd={() => {
                            setDraggedIdx(null);
                            setDragOverIdx(null);
                          }}
                          className={`relative group aspect-square rounded-md overflow-hidden border bg-slate-50 dark:bg-[#12141c] cursor-grab active:cursor-grabbing transition-all select-none ${
                            isDropTarget
                              ? "border-teal-500 ring-2 ring-teal-500 scale-[1.03]"
                              : isDragging
                              ? "opacity-45 border-slate-400"
                              : index === 0
                              ? "border-teal-500/80 ring-1 ring-teal-500/30"
                              : "border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          <img
                            src={src}
                            alt={`Product ${index + 1}`}
                            draggable={false}
                            className="w-full h-full object-cover pointer-events-none"
                          />

                          {/* Drag Handle */}
                          <span
                            title="Drag to reorder"
                            className="absolute top-1 left-1 p-0.5 rounded bg-slate-900/65 text-white opacity-80 group-hover:opacity-100"
                          >
                            <GripVertical className="w-3 h-3" />
                          </span>

                          {/* Serial Number / Main Badge */}
                          {index === 0 ? (
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-teal-600 text-white text-[9px] font-bold uppercase shadow-xs">
                              #1 Main
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleReorderGallery(index, 0);
                              }}
                              title="Click to move to #1 Main"
                              className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/75 hover:bg-teal-600 text-white text-[9px] font-bold transition cursor-pointer"
                            >
                              #{index + 1}
                            </button>
                          )}

                          {/* Delete Button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveGalleryImage(img);
                            }}
                            title="Remove image"
                            className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white opacity-90 hover:opacity-100 transition cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 2. Status Card */}
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs p-5 space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800/80">
                Status
              </h2>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "Active" | "Inactive" | "Draft")}
                className="w-full px-3.5 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
              >
                <option value="Active">Active (Published)</option>
                <option value="Draft">Draft (Hidden)</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {/* 3. Storefront Highlights Checklist (Moved to Right Column) */}
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs p-5 space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800/80">
                Storefront Highlights
              </h2>
              <div className="space-y-2">
                {[
                  { label: "New Arrival", desc: "Show in New Arrivals section", state: isNew, setState: setIsNew },
                  { label: "Trending", desc: "Highlight as Trending Now", state: isTrending, setState: setIsTrending },
                  { label: "Best Seller", desc: "Feature in Best Sellers", state: isBestSeller, setState: setIsBestSeller },
                  { label: "Featured", desc: "Pin to Featured Showcase", state: isFeatured, setState: setIsFeatured },
                ].map((badge) => (
                  <label
                    key={badge.label}
                    className={`flex items-start gap-2.5 p-2.5 rounded-md border text-xs cursor-pointer transition ${badge.state
                      ? "bg-teal-50/70 border-teal-500 text-teal-900 dark:bg-teal-950/40 dark:text-teal-200"
                      : "bg-white dark:bg-[#12141c] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                  >
                    <input
                      type="checkbox"
                      checked={badge.state}
                      onChange={(e) => badge.setState(e.target.checked)}
                      className="rounded text-teal-600 mt-0.5"
                    />
                    <div>
                      <span className="font-semibold block">{badge.label}</span>
                      <span className="text-[11px] text-slate-400">{badge.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* 4. Extra Information */}
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs p-5 space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800/80">
                Extra Information
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Tax Type
                  </label>
                  <select
                    value={taxType}
                    onChange={(e) => setTaxType(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  >
                    <option value="None">None</option>
                    <option value="Exclusive">Exclusive</option>
                    <option value="Inclusive">Inclusive</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Alert Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={alertQuantity}
                    onChange={(e) => setAlertQuantity(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Warranty Type
                  </label>
                  <select
                    value={warrantyType}
                    onChange={(e) => setWarrantyType(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  >
                    <option value="No Warranty">No Warranty</option>
                    <option value="Days">Days</option>
                    <option value="Months">Months</option>
                    <option value="Years">Years</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Warranty Period
                  </label>
                  <input
                    type="text"
                    value={warrantyPeriod}
                    onChange={(e) => setWarrantyPeriod(e.target.value)}
                    placeholder="e.g. 6 Months"
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Submit Bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            to="/inventory/products"
            className="px-5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-8 py-2.5 text-xs font-bold text-white bg-[#1e2530] hover:bg-[#111827] dark:bg-[#0c6760] dark:hover:bg-[#09544e] rounded-md shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? "Saving..." : isEditMode ? "Update Product" : "Create Product"}
          </button>
        </div>
      </form>
    </div>
  );
}
