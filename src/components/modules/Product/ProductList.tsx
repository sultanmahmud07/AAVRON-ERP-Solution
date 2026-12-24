import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  Barcode,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns,
  Download,
  Edit2,
  Eye,
  Filter,
  Globe,
  Loader2,
  Package,
  PackageX,
  Plus,
  Printer,
  RotateCw,
  Search,
  Shirt,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import {
  IProductApiItem,
  useGetAllProductsQuery,
  useRemoveProductMutation,
} from "@/redux/features/product/product.api";
import { IApiError } from "@/types";
import { ProductBarcode } from "./ProductBarcode";
import type { ProductItem } from "./productStorage";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

type StockBucket = "In Stock" | "Low Stock" | "No Stock";

const getStockBucket = (p: IProductApiItem): StockBucket => {
  const qty = Number(p.stock || 0);
  const alertQty = Number(p.alertQuantity ?? 10);
  if (qty <= 0) return "No Stock";
  if (qty <= alertQty) return "Low Stock";
  return "In Stock";
};

const getBrandDisplay = (p: IProductApiItem) => {
  if (p.brandName) return p.brandName;
  if (typeof p.brand === "object" && p.brand?.name) return p.brand.name;
  return "—";
};

const toBarcodeAdapter = (p: IProductApiItem): ProductItem => ({
  id: p._id,
  name: p.name,
  sku: p.sku || p.slug,
  barcode: p.barcode || p.sku || p.slug,
  category: p.category || "Apparel",
  brand: getBrandDisplay(p),
  unit: p.unit || "Piece",
  quantity: p.stock,
  status: getStockBucket(p),
  sellingPrice: p.price,
  purchasePrice: p.purchasePrice || 0,
  image: p.images?.[0] || "",
  createdAt: p.createdAt || new Date().toISOString(),
});

type DatePreset = "All Time" | "Last 7 Days" | "Last 30 Days" | "This Month" | "Last Quarter";

const getDateRangeParams = (preset: DatePreset): { startDate?: string; endDate?: string } => {
  if (preset === "All Time") return {};
  const now = new Date();
  const end = now.toISOString().slice(0, 10);
  const start = new Date(now);
  if (preset === "Last 7 Days") start.setDate(now.getDate() - 7);
  else if (preset === "Last 30 Days") start.setDate(now.getDate() - 30);
  else if (preset === "This Month") start.setDate(1);
  else if (preset === "Last Quarter") start.setMonth(now.getMonth() - 3);
  return { startDate: start.toISOString().slice(0, 10), endDate: end };
};

export default function ProductList() {
  const navigate = useNavigate();
  const { currentUser, isSuperAdmin, isVendorOwner, can } = usePermissions();
  const canCreate = isSuperAdmin || isVendorOwner || can("Product Management", "create");
  const canEdit = isSuperAdmin || isVendorOwner || can("Product Management", "edit");
  const canDelete = isSuperAdmin || isVendorOwner || can("Product Management", "delete");
  const canExport = isSuperAdmin || isVendorOwner || can("Product Management", "export");

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedBrand, setSelectedBrand] = useState("All");
  const [datePreset, setDatePreset] = useState<DatePreset>("All Time");
  const [sortBy, setSortBy] = useState<
    "default" | "price-asc" | "price-desc" | "qty-desc" | "name-asc"
  >("default");

  // Dropdown UI states
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isDateFilterOpen, setIsDateFilterOpen] = useState(false);
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState({
    sku: true,
    category: true,
    brand: true,
    unit: true,
    quantity: true,
    status: true,
    sellingPrice: true,
    purchasePrice: true,
    seo: true,
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [viewProduct, setViewProduct] = useState<IProductApiItem | null>(null);
  const [barcodeProduct, setBarcodeProduct] = useState<IProductApiItem | null>(null);
  const [deleteProductTarget, setDeleteProductTarget] = useState<IProductApiItem | null>(null);

  const dateParams = useMemo(() => getDateRangeParams(datePreset), [datePreset]);

  const {
    data: productsRes,
    isLoading,
    isFetching,
    refetch,
  } = useGetAllProductsQuery(
    {
      limit: "200",
      ...dateParams,
    },
    { skip: !currentUser?.email }
  );
  const [removeProduct, { isLoading: isDeleting }] = useRemoveProductMutation();

  const products: IProductApiItem[] = useMemo(() => {
    const raw = productsRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [productsRes]);

  const stats = useMemo(() => {
    const total = products.length;
    const inStock = products.filter((p) => getStockBucket(p) === "In Stock").length;
    const lowStock = products.filter((p) => getStockBucket(p) === "Low Stock").length;
    const noStock = products.filter((p) => getStockBucket(p) === "No Stock").length;
    return { total, inStock, lowStock, noStock };
  }, [products]);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean) as string[]);
    return ["All", ...Array.from(set)];
  }, [products]);

  const brands = useMemo(() => {
    const set = new Set(
      products.map((p) => getBrandDisplay(p)).filter((b) => b && b !== "—")
    );
    return ["All", ...Array.from(set)];
  }, [products]);

  const processedProducts = useMemo(() => {
    let result = [...products];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku || "").toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          (p.category || "").toLowerCase().includes(q) ||
          getBrandDisplay(p).toLowerCase().includes(q) ||
          (p.metaTitle || "").toLowerCase().includes(q)
      );
    }

    if (selectedCategory !== "All") {
      result = result.filter((p) => p.category === selectedCategory);
    }

    if (selectedStatus !== "All") {
      result = result.filter((p) => getStockBucket(p) === selectedStatus);
    }

    if (selectedBrand !== "All") {
      result = result.filter((p) => getBrandDisplay(p) === selectedBrand);
    }

    switch (sortBy) {
      case "price-asc":
        result.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        result.sort((a, b) => b.price - a.price);
        break;
      case "qty-desc":
        result.sort((a, b) => b.stock - a.stock);
        break;
      case "name-asc":
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        break;
    }

    return result;
  }, [products, searchQuery, selectedCategory, selectedStatus, selectedBrand, sortBy]);

  const totalPages = Math.ceil(processedProducts.length / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return processedProducts.slice(start, start + pageSize);
  }, [processedProducts, safeCurrentPage, pageSize]);

  const confirmDelete = async () => {
    if (!deleteProductTarget) return;
    try {
      await removeProduct(deleteProductTarget._id).unwrap();
      toast.success(`Product "${deleteProductTarget.name}" deleted successfully`);
      setDeleteProductTarget(null);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete product."));
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "Product Name,Slug,SKU,Category,Subcategory,Brand,Unit,Quantity,Stock Status,Sale Price,Purchase Price,Meta Title",
    ];
    const rows = processedProducts.map(
      (p) =>
        `"${p.name.replace(/"/g, '""')}","${p.slug}","${p.sku || ""}","${p.category || ""}","${
          p.subcategory || ""
        }","${getBrandDisplay(p)}","${p.unit || "Piece"}","${p.stock}","${getStockBucket(p)}","${
          p.price
        }","${p.purchasePrice || 0}","${(p.metaTitle || "").replace(/"/g, '""')}"`
    );
    const blob = new Blob([[...headers, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `products_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setIsExportOpen(false);
    toast.success("Exported products to CSV");
  };

  const handleExportJSON = () => {
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify(processedProducts, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `products_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setIsExportOpen(false);
    toast.success("Exported products to JSON");
  };

  const renderStatusBadge = (bucket: StockBucket) => {
    switch (bucket) {
      case "In Stock":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/30">
            In Stock
          </span>
        );
      case "Low Stock":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200/50 dark:border-amber-800/30">
            Low Stock
          </span>
        );
      case "No Stock":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/50 dark:border-rose-800/30">
            No Stock
          </span>
        );
    }
  };

  const visibleColCount =
    2 +
    (visibleColumns.sku ? 1 : 0) +
    (visibleColumns.category ? 1 : 0) +
    (visibleColumns.brand ? 1 : 0) +
    (visibleColumns.unit ? 1 : 0) +
    (visibleColumns.quantity ? 1 : 0) +
    (visibleColumns.status ? 1 : 0) +
    (visibleColumns.sellingPrice ? 1 : 0) +
    (visibleColumns.purchasePrice ? 1 : 0) +
    (visibleColumns.seo ? 1 : 0);

  return (
    <div className="space-y-4 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Products
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage catalog inventory, pricing, Cloudinary galleries, and SEO metadata
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-xs shadow-2xs transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>

          {canExport && (
            <div className="relative">
              <button
                onClick={() => setIsExportOpen(!isExportOpen)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-xs shadow-2xs transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
                <span className="text-[10px] text-slate-400 ml-0.5">▾</span>
              </button>

              {isExportOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setIsExportOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-44 bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-800 rounded-md shadow-lg py-1.5 z-30 text-xs">
                    <button
                      onClick={handleExportCSV}
                      className="w-full text-left px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Export as CSV
                    </button>
                    <button
                      onClick={handleExportJSON}
                      className="w-full text-left px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Export as JSON
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {canCreate && (
            <Link
              to="/inventory/product/add"
              className="flex items-center gap-2 px-4 py-2 rounded-md bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New</span>
            </Link>
          )}
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md p-5 flex items-center justify-between shadow-2xs">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Products
            </span>
            <div className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {stats.total}
            </div>
            <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40">
              <TrendingUp className="w-3 h-3" />
              <span>Live catalog</span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md p-5 flex items-center justify-between shadow-2xs">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              In Stock
            </span>
            <div className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {stats.inStock}
            </div>
            <span className="text-[11px] text-slate-400 block font-medium">Ready to sell</span>
          </div>
          <div className="w-11 h-11 rounded-md bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md p-5 flex items-center justify-between shadow-2xs">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Low Stock
            </span>
            <div className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {stats.lowStock}
            </div>
            <span className="text-[11px] text-slate-400 block font-medium">Below alert level</span>
          </div>
          <div className="w-11 h-11 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md p-5 flex items-center justify-between shadow-2xs">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              No Stock
            </span>
            <div className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {stats.noStock}
            </div>
            <span className="text-[11px] text-slate-400 block font-medium">Needs restock</span>
          </div>
          <div className="w-11 h-11 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <PackageX className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md p-4 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative min-w-[240px] flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search products by name, SKU, category..."
                className="w-full pl-9 pr-8 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400/50"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setIsDateFilterOpen(!isDateFilterOpen)}
                className="flex items-center gap-2 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{datePreset}</span>
              </button>
              {isDateFilterOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setIsDateFilterOpen(false)} />
                  <div className="absolute left-0 mt-1.5 w-48 bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-800 rounded-md shadow-lg p-2 z-30 text-xs space-y-1">
                    {(
                      ["All Time", "Last 7 Days", "Last 30 Days", "This Month", "Last Quarter"] as DatePreset[]
                    ).map((range) => (
                      <button
                        key={range}
                        onClick={() => {
                          setDatePreset(range);
                          setCurrentPage(1);
                          setIsDateFilterOpen(false);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded text-xs font-medium ${
                          datePreset === range
                            ? "bg-slate-900 text-white dark:bg-slate-700"
                            : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                      >
                        {range}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Filter Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium cursor-pointer ${
                  selectedCategory !== "All" ||
                  selectedStatus !== "All" ||
                  selectedBrand !== "All"
                    ? "border-teal-500 bg-teal-50/40 text-teal-700 dark:bg-teal-950/30 dark:text-teal-400"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-slate-700 dark:text-slate-300"
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filter</span>
                <span className="text-[10px] text-slate-400">▾</span>
              </button>

              {isFilterOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setIsFilterOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-64 bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-800 rounded-md shadow-lg p-3 z-30 text-xs space-y-3">
                    <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        Filter Products
                      </span>
                      <button
                        onClick={() => {
                          setSelectedCategory("All");
                          setSelectedStatus("All");
                          setSelectedBrand("All");
                          setIsFilterOpen(false);
                        }}
                        className="text-[11px] text-teal-600 hover:underline"
                      >
                        Reset All
                      </button>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                        Category
                      </label>
                      <select
                        value={selectedCategory}
                        onChange={(e) => {
                          setSelectedCategory(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-xs"
                      >
                        {categories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                        Stock Status
                      </label>
                      <select
                        value={selectedStatus}
                        onChange={(e) => {
                          setSelectedStatus(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-xs"
                      >
                        <option value="All">All Statuses</option>
                        <option value="In Stock">In Stock</option>
                        <option value="Low Stock">Low Stock</option>
                        <option value="No Stock">No Stock</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                        Brand
                      </label>
                      <select
                        value={selectedBrand}
                        onChange={(e) => {
                          setSelectedBrand(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] text-xs"
                      >
                        {brands.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Sort By */}
            <div className="relative">
              <button
                onClick={() => setIsSortOpen(!isSortOpen)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>Sort By</span>
              </button>
              {isSortOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setIsSortOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-48 bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-800 rounded-md shadow-lg py-1.5 z-30 text-xs">
                    {[
                      { label: "Default (Newest)", value: "default" },
                      { label: "Price: Low to High", value: "price-asc" },
                      { label: "Price: High to Low", value: "price-desc" },
                      { label: "Stock: High to Low", value: "qty-desc" },
                      { label: "Name: A to Z", value: "name-asc" },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          setSortBy(opt.value as typeof sortBy);
                          setIsSortOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800/60 ${
                          sortBy === opt.value
                            ? "font-bold text-teal-600 dark:text-teal-400"
                            : "text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Columns */}
            <div className="relative">
              <button
                onClick={() => setIsColumnsOpen(!isColumnsOpen)}
                className="p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs cursor-pointer"
                title="Column visibility"
              >
                <Columns className="w-3.5 h-3.5" />
              </button>
              {isColumnsOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setIsColumnsOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-44 bg-white dark:bg-[#181b24] border border-slate-200 dark:border-slate-800 rounded-md shadow-lg p-2 z-30 text-xs space-y-1">
                    {(
                      [
                        ["sku", "SKU"],
                        ["category", "Category"],
                        ["brand", "Brand"],
                        ["unit", "Unit"],
                        ["quantity", "Quantity"],
                        ["status", "Status"],
                        ["sellingPrice", "Sale Price"],
                        ["purchasePrice", "Purchase Price"],
                        ["seo", "SEO Status"],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="flex items-center gap-2 px-1.5 py-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={visibleColumns[key]}
                          onChange={(e) =>
                            setVisibleColumns((prev) => ({ ...prev, [key]: e.target.checked }))
                          }
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Refresh */}
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
                setSelectedStatus("All");
                setSelectedBrand("All");
                setDatePreset("All Time");
                refetch();
                toast.success("Product list refreshed");
              }}
              className="p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs cursor-pointer"
              title="Refresh Products"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin text-teal-600" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#181b24] border border-slate-200/80 dark:border-slate-800/80 rounded-md shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4 min-w-[240px]">Product</th>
                {visibleColumns.sku && <th className="py-3.5 px-4">SKU</th>}
                {visibleColumns.category && <th className="py-3.5 px-4">Category</th>}
                {visibleColumns.brand && <th className="py-3.5 px-4">Brand</th>}
                {visibleColumns.unit && <th className="py-3.5 px-4">Unit</th>}
                {visibleColumns.quantity && <th className="py-3.5 px-4">Qty</th>}
                {visibleColumns.status && <th className="py-3.5 px-4">Status</th>}
                {visibleColumns.sellingPrice && <th className="py-3.5 px-4">Sale Price</th>}
                {visibleColumns.purchasePrice && <th className="py-3.5 px-4">Purchase Price</th>}
                {visibleColumns.seo && <th className="py-3.5 px-4">SEO</th>}
                <th className="py-3.5 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={visibleColCount} className="py-14 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                    Loading products...
                  </td>
                </tr>
              ) : paginatedProducts.length > 0 ? (
                paginatedProducts.map((product) => {
                  const bucket = getStockBucket(product);
                  const hasSeo = Boolean(
                    product.metaTitle && product.metaDescription && product.focusKeyword
                  );
                  return (
                    <tr
                      key={product._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0">
                            {product.images?.[0] ? (
                              <img
                                src={product.images[0]}
                                alt={product.imageAltText || product.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-400">
                                <Shirt className="w-5 h-5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 dark:text-white block truncate max-w-[240px] text-[13px]">
                              {product.name}
                            </span>
                            <span className="text-[11px] text-slate-400 block truncate max-w-[240px]">
                              /{product.slug}
                            </span>
                          </div>
                        </div>
                      </td>

                      {visibleColumns.sku && (
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {product.sku || "—"}
                        </td>
                      )}

                      {visibleColumns.category && (
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400 font-medium">
                          <div>{product.category || "—"}</div>
                          {product.subcategory && (
                            <div className="text-[10px] text-slate-400">{product.subcategory}</div>
                          )}
                        </td>
                      )}

                      {visibleColumns.brand && (
                        <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300">
                          {getBrandDisplay(product)}
                        </td>
                      )}

                      {visibleColumns.unit && (
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                          {product.unit || "Piece"}
                        </td>
                      )}

                      {visibleColumns.quantity && (
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          {product.stock}
                        </td>
                      )}

                      {visibleColumns.status && (
                        <td className="py-3 px-4">{renderStatusBadge(bucket)}</td>
                      )}

                      {visibleColumns.sellingPrice && (
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          ৳{Number(product.price || 0).toLocaleString()}
                          {product.compareAtPrice && product.compareAtPrice > product.price && (
                            <span className="ml-1.5 text-[10px] line-through text-slate-400 font-normal">
                              ৳{Number(product.compareAtPrice).toLocaleString()}
                            </span>
                          )}
                        </td>
                      )}

                      {visibleColumns.purchasePrice && (
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          ৳{Number(product.purchasePrice || 0).toLocaleString()}
                        </td>
                      )}

                      {visibleColumns.seo && (
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                              hasSeo
                                ? "bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300"
                                : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                            }`}
                          >
                            <Globe className="w-3 h-3" />
                            {hasSeo ? "SEO Ready" : "Basic"}
                          </span>
                        </td>
                      )}

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => setViewProduct(product)}
                            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                            title="Quick View"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canEdit && (
                            <button
                              onClick={() =>
                                navigate(`/inventory/products/edit/${product._id}`)
                              }
                              className="p-1.5 rounded hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-600"
                              title="Edit Product"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => setBarcodeProduct(product)}
                            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                            title="Print Barcode"
                          >
                            <Barcode className="w-3.5 h-3.5" />
                          </button>
                          {canDelete && (
                            <button
                              onClick={() => setDeleteProductTarget(product)}
                              className="p-1.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600"
                              title="Delete Product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={visibleColCount} className="py-12 text-center text-slate-400">
                    No products found. Click &ldquo;Add New&rdquo; to create your first product.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span>Showing</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-700 rounded text-xs"
            >
              <option value={5}>5 / Pages</option>
              <option value={10}>10 / Pages</option>
              <option value={20}>20 / Pages</option>
              <option value={50}>50 / Pages</option>
            </select>
            <span className="text-slate-400">({processedProducts.length} total)</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safeCurrentPage === 1}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-7 h-7 rounded text-xs font-medium ${
                  safeCurrentPage === page
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold"
                    : "border border-slate-200 dark:border-slate-700"
                }`}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safeCurrentPage === totalPages}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick View Modal */}
      {viewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#181b24] rounded-md max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {viewProduct.name}
                </h3>
                <p className="text-[11px] text-slate-400">
                  SKU: {viewProduct.sku || "—"} • /{viewProduct.slug}
                </p>
              </div>
              <button
                onClick={() => setViewProduct(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto text-xs">
              <div className="flex flex-col sm:flex-row gap-5">
                <div className="w-36 h-36 rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 bg-slate-50">
                  {viewProduct.images?.[0] ? (
                    <img
                      src={viewProduct.images[0]}
                      alt={viewProduct.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <Shirt className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div className="space-y-2 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">
                      ৳{Number(viewProduct.price).toLocaleString()}
                    </span>
                    {viewProduct.compareAtPrice && viewProduct.compareAtPrice > viewProduct.price && (
                      <span className="text-sm line-through text-slate-400">
                        ৳{Number(viewProduct.compareAtPrice).toLocaleString()}
                      </span>
                    )}
                  </div>
                  {viewProduct.subtitle && (
                    <p className="text-slate-600 dark:text-slate-300 font-medium">
                      {viewProduct.subtitle}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                    <div>
                      <span className="text-slate-400">Category: </span>
                      <span className="font-semibold">{viewProduct.category || "—"}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Brand: </span>
                      <span className="font-semibold">{getBrandDisplay(viewProduct)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Stock: </span>
                      <span className="font-semibold">{viewProduct.stock} pcs</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Sizes: </span>
                      <span className="font-semibold">
                        {(viewProduct.sizes || []).join(", ") || "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* SEO Metadata Summary */}
              <div className="p-4 rounded-md bg-slate-50 dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="text-[10px] font-bold uppercase text-teal-600">
                  SEO Snippet Preview
                </div>
                <div className="text-sm font-semibold text-blue-700 dark:text-blue-400">
                  {viewProduct.metaTitle || viewProduct.name}
                </div>
                <p className="text-slate-600 dark:text-slate-400">
                  {viewProduct.metaDescription || viewProduct.shortDescription || "No meta description set."}
                </p>
                {viewProduct.metaKeywords && viewProduct.metaKeywords.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {viewProduct.metaKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px]"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Barcode Modal */}
      {barcodeProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#181b24] rounded-md max-w-2xl w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-800">
            <ProductBarcode
              product={toBarcodeAdapter(barcodeProduct)}
              onClose={() => setBarcodeProduct(null)}
            />
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteProductTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#181b24] rounded-md max-w-sm w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Delete Product?
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to delete &ldquo;{deleteProductTarget.name}&rdquo;?
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setDeleteProductTarget(null)}
                className="px-4 py-1.5 text-xs font-medium border border-slate-300 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={isDeleting}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md disabled:opacity-60"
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
