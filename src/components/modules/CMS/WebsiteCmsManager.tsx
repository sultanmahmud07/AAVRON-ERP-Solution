/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  GripVertical,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  LayoutGrid,
  Loader2,
  Megaphone,
  Navigation,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import {
  ICategoryApiItem,
  useGetAllCategoriesQuery,
} from "@/redux/features/category/category.api";
import {
  ICmsData,
  ICmsFeaturedCategory,
  ICmsHeroBanner,
  ICmsHomeSection,
  ICmsNavbarItem,
  ICmsPromoBanner,
  ICmsRunwayHero,
  ICmsRunwayLook,
  ICmsRunwayPinItem,
  TCmsProductSourceType,
  TCmsSectionType,
  useGetCmsQuery,
  useUploadCmsImageMutation,
  useUpsertCmsMutation,
} from "@/redux/features/cms/cms.api";
import {
  IProductApiItem,
  useGetAllProductsQuery,
} from "@/redux/features/product/product.api";
import { IVendorItem, useGetAllVendorsQuery } from "@/redux/features/vendor/vendor.api";
import { IApiError } from "@/types";
import { getActiveTenant, TENANT_CHANGED_EVENT } from "@/utils/tenantContext";

const getErrorMessage = (err: unknown, fallback: string) =>
  (err as IApiError)?.data?.message || fallback;

type CmsTab = "sections" | "runway" | "navbar" | "banners" | "categories" | "seo";

const SECTION_TYPE_META: Record<
  TCmsSectionType,
  { label: string; colorClass: string }
> = {
  hero: {
    label: "Hero Carousel",
    colorClass: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300",
  },
  runway_hero: {
    label: "Try the Look Runway Hero",
    colorClass: "bg-pink-50 text-pink-700 dark:bg-pink-950/40 dark:text-pink-300",
  },
  featured_categories: {
    label: "Featured Categories",
    colorClass: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
  },
  curated_tabs: {
    label: "Tabbed Product Slider",
    colorClass: "bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300",
  },
  product_slider: {
    label: "Product Slider",
    colorClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  promo_banner: {
    label: "Promo Banner",
    colorClass: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },
  brand_statement: {
    label: "Brand Manifesto",
    colorClass: "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300",
  },
  social_gallery: {
    label: "Community Lookbook",
    colorClass: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
  },
  newsletter: {
    label: "Newsletter Signup",
    colorClass: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
};

const DEFAULT_RUNWAY_HERO: ICmsRunwayHero = {
  enabled: true,
  title: "Try the Look.",
  subtitle: "Styled head to toe with real catalog pieces. Drag to orbit or tap a pin to shop.",
  autoplay: true,
  autoplaySpeed: 5000,
  accentColor: "#3b0305",
  looks: [],
};

const WEAR_SLOT_PRESETS = [
  "T-Shirt",
  "Pant",
  "Sneaker",
  "Hoodie",
  "Sweatshirt",
  "Jacket",
  "Watch",
  "Cap",
  "Belt",
  "Bag",
];

const DEFAULT_PROMO: ICmsPromoBanner = {
  isActive: true,
  badgeText: "Featured Capsule",
  headline: "EVERYDAY ESSENTIALS, ELEVATED.",
  description:
    "Explore our signature seasonal releases, factory-direct quality control, and nationwide cash-on-delivery.",
  primaryCtaLabel: "Shop All Products",
  primaryCtaHref: "/products",
  secondaryCtaLabel: "Browse Collections",
  secondaryCtaHref: "/categories",
  image: "/images/banners/secound-banner-design.png",
  imageAlt: "Promotional Banner",
  pillars: ["VERIFIED QUALITY", "CURATED ESSENTIALS", "DIRECT QC CHECKED", "NATIONWIDE COD"],
};

export default function WebsiteCmsManager() {
  const { currentUser, isSuperAdmin, isVendorOwner, vendorId: myVendorId, can } =
    usePermissions();
  const canEdit = isSuperAdmin || isVendorOwner || can("Category Management", "edit");

  const [tenantState, setTenantState] = useState(() => getActiveTenant());
  useEffect(() => {
    const syncTenant = () => setTenantState(getActiveTenant());
    window.addEventListener(TENANT_CHANGED_EVENT, syncTenant);
    return () => window.removeEventListener(TENANT_CHANGED_EVENT, syncTenant);
  }, []);

  const [selectedVendorId, setSelectedVendorId] = useState("");
  const { data: vendorsRes } = useGetAllVendorsQuery(
    { limit: "100" },
    { skip: !isSuperAdmin }
  );
  const vendors: IVendorItem[] = useMemo(() => {
    const raw = (vendorsRes as { data?: IVendorItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [vendorsRes]);

  const effectiveVendorId =
    tenantState.vendorId || selectedVendorId || myVendorId || vendors[0]?._id || "";

  useEffect(() => {
    if (!selectedVendorId && (tenantState.vendorId || myVendorId || vendors[0]?._id)) {
      setSelectedVendorId(tenantState.vendorId || myVendorId || vendors[0]?._id || "");
    }
  }, [selectedVendorId, tenantState.vendorId, myVendorId, vendors]);

  const {
    data: cmsRes,
    isLoading,
    isFetching,
    refetch,
  } = useGetCmsQuery(
    effectiveVendorId ? { vendor: effectiveVendorId } : undefined,
    { skip: !currentUser?.email || !effectiveVendorId }
  );

  const { data: categoriesRes } = useGetAllCategoriesQuery(
    {
      limit: "200",
      ...(isSuperAdmin && effectiveVendorId ? { vendor: effectiveVendorId } : {}),
    },
    { skip: !currentUser?.email || !effectiveVendorId }
  );
  const catalogCategories: ICategoryApiItem[] = useMemo(() => {
    const raw = (categoriesRes as { data?: ICategoryApiItem[] } | undefined)?.data;
    return Array.isArray(raw) ? raw : [];
  }, [categoriesRes]);

  const { data: productsRes } = useGetAllProductsQuery(
    {
      limit: "200",
      ...(isSuperAdmin && effectiveVendorId ? { vendor: effectiveVendorId } : {}),
    },
    { skip: !currentUser?.email || !effectiveVendorId }
  );
  const catalogProducts: IProductApiItem[] = useMemo(() => {
    const raw = productsRes?.data;
    return Array.isArray(raw) ? raw : [];
  }, [productsRes]);

  const [upsertCms, { isLoading: isSaving }] = useUpsertCmsMutation();
  const [uploadCmsImage] = useUploadCmsImageMutation();

  const [activeTab, setActiveTab] = useState<CmsTab>("sections");

  // Editable CMS states
  const [announcementEnabled, setAnnouncementEnabled] = useState(true);
  const [announcementText, setAnnouncementText] = useState("");

  const [brandName, setBrandName] = useState("");
  const [tagline, setTagline] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [phone, setPhone] = useState("");
  const [navItems, setNavItems] = useState<ICmsNavbarItem[]>([]);

  const [heroBanners, setHeroBanners] = useState<ICmsHeroBanner[]>([]);
  const [promoBanner, setPromoBanner] = useState<ICmsPromoBanner>(DEFAULT_PROMO);

  const [catEyebrow, setCatEyebrow] = useState("Curated Categories");
  const [catTitle, setCatTitle] = useState("Shop By Collection");
  const [showAllActiveCats, setShowAllActiveCats] = useState(false);
  const [featuredCategories, setFeaturedCategories] = useState<ICmsFeaturedCategory[]>([]);

  const [homeSections, setHomeSections] = useState<ICmsHomeSection[]>([]);
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(null);
  const [productPickerQuery, setProductPickerQuery] = useState("");

  const [runwayHero, setRunwayHero] = useState<ICmsRunwayHero>(DEFAULT_RUNWAY_HERO);
  const [activePinTarget, setActivePinTarget] = useState<{
    lookId: string;
    itemId: string;
  } | null>(null);

  const [seoMetaTitle, setSeoMetaTitle] = useState("");
  const [seoMetaDescription, setSeoMetaDescription] = useState("");
  const [seoOgImage, setSeoOgImage] = useState("");

  const [deletedImages, setDeletedImages] = useState<string[]>([]);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  // Drag reorder indices
  const [dragNavIdx, setDragNavIdx] = useState<number | null>(null);
  const [dragHeroIdx, setDragHeroIdx] = useState<number | null>(null);
  const [dragCatIdx, setDragCatIdx] = useState<number | null>(null);
  const [dragSecIdx, setDragSecIdx] = useState<number | null>(null);

  // New navbar link quick add state
  const [newNavLabel, setNewNavLabel] = useState("");
  const [newNavHref, setNewNavHref] = useState("");

  const logoInputRef = useRef<HTMLInputElement>(null);
  const promoInputRef = useRef<HTMLInputElement>(null);
  const ogInputRef = useRef<HTMLInputElement>(null);

  // Sync loaded CMS data into state
  useEffect(() => {
    const data = (cmsRes as { data?: ICmsData } | undefined)?.data;
    if (!data) return;

    setAnnouncementEnabled(data.announcementBar?.enabled ?? true);
    setAnnouncementText(data.announcementBar?.text || "");

    setBrandName(data.navbar?.brandName || "");
    setTagline(data.navbar?.tagline || "");
    setLogoUrl(data.navbar?.logo || "");
    setPhone(data.navbar?.phone || "");
    setNavItems(
      [...(data.navbar?.items || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    );

    setHeroBanners(
      [...(data.heroBanners || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    );

    setPromoBanner({
      ...DEFAULT_PROMO,
      ...(data.promoBanner || {}),
      pillars:
        data.promoBanner?.pillars && data.promoBanner.pillars.length > 0
          ? data.promoBanner.pillars
          : DEFAULT_PROMO.pillars,
    });

    setCatEyebrow(data.featuredCategories?.sectionEyebrow || "Curated Categories");
    setCatTitle(data.featuredCategories?.sectionTitle || "Shop By Collection");
    setShowAllActiveCats(Boolean(data.featuredCategories?.showAllActiveCategories));
    setFeaturedCategories(
      [...(data.featuredCategories?.items || [])].sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0)
      )
    );

    setHomeSections(
      [...(data.homeSections || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    );

    if (data.runwayHero) {
      setRunwayHero({
        ...DEFAULT_RUNWAY_HERO,
        ...data.runwayHero,
        looks: [...(data.runwayHero.looks || [])].sort(
          (a, b) => (a.order ?? 0) - (b.order ?? 0)
        ),
      });
    } else {
      setRunwayHero(DEFAULT_RUNWAY_HERO);
    }

    setSeoMetaTitle(data.seo?.metaTitle || "");
    setSeoMetaDescription(data.seo?.metaDescription || "");
    setSeoOgImage(data.seo?.ogImage || "");
    setDeletedImages([]);
  }, [cmsRes]);

  const handleCloudinaryUpload = async (
    file: File,
    uploadKey: string,
    previousUrl?: string
  ): Promise<string | null> => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose a valid image file.");
      return null;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image size must be 8MB or less.");
      return null;
    }

    const fd = new FormData();
    fd.append("file", file);
    setUploadingKey(uploadKey);
    try {
      const res = await uploadCmsImage(fd).unwrap();
      const url = (res as { data?: { url?: string } })?.data?.url;
      if (!url) {
        toast.error("Upload failed: no URL returned.");
        return null;
      }
      if (previousUrl && previousUrl.includes("res.cloudinary.com")) {
        setDeletedImages((prev) => Array.from(new Set([...prev, previousUrl])));
      }
      toast.success("Image uploaded to Cloudinary (erp/cms)");
      return url;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to upload image."));
      return null;
    } finally {
      setUploadingKey(null);
    }
  };

  const reorderList = <T,>(list: T[], from: number, to: number): T[] => {
    if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
      return list;
    }
    const next = [...list];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    return next;
  };

  // Homepage Section Actions
  const handleAddSection = (type: TCmsSectionType) => {
    const id = `sec-${type}-${Date.now()}`;
    const baseSection: ICmsHomeSection = {
      id,
      type,
      order: homeSections.length,
      isVisible: true,
      ...(type === "product_slider"
        ? {
            subtitle: "Featured Drop",
            title: "Custom Product Slider",
            description: "Hand-curated essentials selected for your storefront.",
            viewAllLabel: "View All Products",
            viewAllHref: "/products",
            sourceType: "trending" as TCmsProductSourceType,
            categorySlug: "",
            productIds: [],
            limit: 8,
            sectionBg: "white" as const,
            hasBorder: false,
            autoPlayInterval: 4800,
          }
        : type === "curated_tabs"
        ? {
            subtitle: "Popular Picks",
            title: "Trending Now",
          }
        : type === "social_gallery"
        ? {
            subtitle: "Community Lookbook",
            title: "Styled By The Community",
            socialHandle: "@ARVYNO_BD",
            socialUrl: "https://instagram.com/arvyno_bd",
            lookbookItems: [
              {
                id: `lb-${Date.now()}`,
                image: "/images/banners/banner-1.png",
                handle: "@arvyno_bd",
                caption: "Community featured style.",
                href: "/products",
              },
            ],
          }
        : {
            title: SECTION_TYPE_META[type].label,
            subtitle: "",
          }),
    };

    setHomeSections((prev) => [...prev, baseSection]);
    setExpandedSectionId(id);
    toast.success(`Added ${SECTION_TYPE_META[type].label} section`);
  };

  const updateSectionField = (
    sectionId: string,
    patch: Partial<ICmsHomeSection>
  ) => {
    setHomeSections((prev) =>
      prev.map((sec) => (sec.id === sectionId ? { ...sec, ...patch } : sec))
    );
  };

  // Navbar Actions
  const handleAddNavLink = () => {
    if (!newNavLabel.trim() || !newNavHref.trim()) {
      toast.error("Please enter both link label and URL.");
      return;
    }
    const nextItem: ICmsNavbarItem = {
      id: `nav-${Date.now()}`,
      label: newNavLabel.trim(),
      href: newNavHref.trim(),
      order: navItems.length,
      isVisible: true,
      isExternal: newNavHref.trim().startsWith("http"),
    };
    setNavItems((prev) => [...prev, nextItem]);
    setNewNavLabel("");
    setNewNavHref("");
  };

  const handleSyncNavFromCategories = () => {
    const activeCats = catalogCategories.filter((c) => c.status !== "Inactive");
    if (activeCats.length === 0) {
      toast.info("No active categories found for this company.");
      return;
    }
    let added = 0;
    const next = [...navItems];
    for (const cat of activeCats) {
      const href = `/categories/${cat.slug}`;
      if (!next.some((i) => i.href === href)) {
        next.push({
          id: `nav-cat-${cat._id}`,
          label: cat.name,
          href,
          order: next.length,
          isVisible: true,
          isExternal: false,
        });
        added += 1;
      }
    }
    setNavItems(next);
    toast.success(
      added > 0 ? `Added ${added} category link(s) to navbar` : "All categories are already in navbar"
    );
  };

  // Hero Banner Actions
  const handleAddHeroSlide = () => {
    const nextSlide: ICmsHeroBanner = {
      id: `hero-${Date.now()}`,
      eyebrow: "NEW COLLECTION  •  LIMITED DROP",
      headline: "NEW SEASON ESSENTIALS",
      subtitle: "CURATED QUALITY DELIVERED NATIONWIDE",
      ctaLabel: "SHOP NOW",
      ctaHref: "/products",
      secondaryLabel: "EXPLORE",
      secondaryHref: "/categories",
      image: "/images/banners/banner-1.png",
      imageAlt: "Storefront Hero Banner",
      order: heroBanners.length,
      isActive: true,
    };
    setHeroBanners((prev) => [...prev, nextSlide]);
  };

  const handleRemoveHeroSlide = (slide: ICmsHeroBanner) => {
    if (slide.image?.includes("res.cloudinary.com")) {
      setDeletedImages((prev) => Array.from(new Set([...prev, slide.image])));
    }
    setHeroBanners((prev) => prev.filter((s) => s.id !== slide.id));
  };

  // Category Card Actions
  const handleSyncFeaturedCategories = () => {
    const activeCats = catalogCategories.filter((c) => c.status !== "Inactive");
    if (activeCats.length === 0) {
      toast.info("No active categories found for this company.");
      return;
    }
    let added = 0;
    const next = [...featuredCategories];
    for (const cat of activeCats) {
      if (!next.some((f) => f.slug === cat.slug || f.categoryId === cat._id)) {
        next.push({
          id: `feat-${cat._id}`,
          categoryId: cat._id,
          name: cat.name,
          slug: cat.slug,
          image: cat.image || "/images/banners/banner-1.png",
          tagline: cat.tagline || `Explore ${cat.name}`,
          badge: cat.badge || "",
          startingPrice: cat.startingPrice || 0,
          order: next.length,
          isVisible: true,
        });
        added += 1;
      }
    }
    setFeaturedCategories(next);
    toast.success(
      added > 0
        ? `Synced ${added} catalog category card(s)`
        : "All active categories are already listed"
    );
  };

  const handleSaveAll = async () => {
    if (!effectiveVendorId) {
      toast.error("Please select a Company / Vendor first.");
      return;
    }

    const payload = {
      vendor: effectiveVendorId,
      ...(tenantState.branchId ? { branch: tenantState.branchId } : {}),
      announcementBar: {
        enabled: announcementEnabled,
        text: announcementText.trim(),
      },
      navbar: {
        brandName: brandName.trim() || "ARVYNO",
        tagline: tagline.trim(),
        logo: logoUrl.trim(),
        phone: phone.trim(),
        items: navItems.map((item, idx) => ({ ...item, order: idx })),
      },
      heroBanners: heroBanners.map((b, idx) => ({ ...b, order: idx })),
      promoBanner,
      featuredCategories: {
        sectionEyebrow: catEyebrow.trim(),
        sectionTitle: catTitle.trim(),
        showAllActiveCategories: showAllActiveCats,
        items: featuredCategories.map((c, idx) => ({ ...c, order: idx })),
      },
      runwayHero: {
        ...runwayHero,
        looks: (runwayHero.looks || []).map((look, idx) => ({
          ...look,
          order: idx,
        })),
      },
      homeSections: homeSections.map((sec, idx) => ({ ...sec, order: idx })),
      seo: {
        metaTitle: seoMetaTitle.trim(),
        metaDescription: seoMetaDescription.trim(),
        ogImage: seoOgImage.trim(),
      },
      ...(deletedImages.length > 0 ? { deleteImages: deletedImages } : {}),
    };

    try {
      await upsertCms(payload).unwrap();
      setDeletedImages([]);
      toast.success("Website CMS configuration saved & published!");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to save Website CMS."));
    }
  };

  if (!effectiveVendorId && isSuperAdmin) {
    return (
      <div className="p-8 bg-white dark:bg-[#181b24] rounded-md border border-slate-200 dark:border-slate-800 text-center space-y-3">
        <Globe className="w-10 h-10 mx-auto text-teal-600" />
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Select a Company / Vendor to Manage Website CMS
        </h2>
        <p className="text-xs text-slate-500">
          Use the top workspace selector or create a vendor first.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 block">
            Storefront Content Management System
          </span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Website CMS
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Create &amp; reorder homepage product sections, navbar links, banners, lookbooks, and categories
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isSuperAdmin && !tenantState.vendorId && vendors.length > 0 && (
            <select
              value={selectedVendorId}
              onChange={(e) => setSelectedVendorId(e.target.value)}
              className="px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] text-slate-800 dark:text-slate-200"
            >
              {vendors.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Reload
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={isSaving || Boolean(uploadingKey)}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#0c6760] hover:bg-[#09544e] rounded-md shadow-xs transition cursor-pointer disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              {isSaving ? "Publishing..." : "Save & Publish CMS"}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-[#181b24] p-2.5 rounded-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs flex flex-wrap gap-2">
        {(
          [
            { key: "sections", label: "Homepage Sections & Serial", icon: Layers },
            { key: "runway", label: "Try the Look Hero", icon: Sparkles },
            { key: "navbar", label: "Navbar & Branding", icon: Navigation },
            { key: "banners", label: "Hero & Promo Banners", icon: ImageIcon },
            { key: "categories", label: "Featured Categories", icon: LayoutGrid },
            { key: "seo", label: "Homepage SEO", icon: Globe },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition cursor-pointer ${
                active
                  ? "bg-[#0c6760]/10 dark:bg-[#0c6760]/20 text-[#0c6760] dark:text-teal-400 border border-[#0c6760]/30"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-sm text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
          Loading Website CMS configuration...
        </div>
      ) : (
        <>
          {/* TAB 1: HOMEPAGE SECTIONS & SECTION SERIAL */}
          {activeTab === "sections" && (
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Homepage Sections &amp; Display Serial ({homeSections.length})
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Drag sections or use ▲ ▼ arrows to control the exact top-to-bottom layout order on your storefront
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddSection("runway_hero")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-pink-500/40 text-pink-700 dark:text-pink-300 bg-pink-50/50 dark:bg-pink-950/30 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Runway Hero
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddSection("product_slider")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Product Slider
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddSection("curated_tabs")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-teal-500/40 text-teal-700 dark:text-teal-300 bg-teal-50/50 dark:bg-teal-950/30 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Tabbed Slider
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddSection("social_gallery")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Lookbook
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {homeSections.map((sec, idx) => {
                  const meta = SECTION_TYPE_META[sec.type];
                  const isExpanded = expandedSectionId === sec.id;
                  return (
                    <div
                      key={sec.id}
                      draggable
                      onDragStart={() => setDragSecIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragSecIdx !== null) {
                          setHomeSections((prev) => reorderList(prev, dragSecIdx, idx));
                        }
                        setDragSecIdx(null);
                      }}
                      className={`rounded-md border transition ${
                        sec.isVisible
                          ? "border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#12141c]"
                          : "border-slate-200/60 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-900/30 opacity-75"
                      }`}
                    >
                      {/* Row Header */}
                      <div className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-mono text-[11px] font-bold">
                            #{idx + 1}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded text-[11px] font-semibold ${meta.colorClass}`}
                          >
                            {meta.label}
                          </span>
                          <div className="min-w-0">
                            <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">
                              {sec.title || meta.label}
                            </span>
                            {sec.subtitle && (
                              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                                {sec.subtitle}
                                {sec.type === "product_slider" && sec.sourceType
                                  ? ` • Source: ${sec.sourceType.replace("_", " ")}${
                                      sec.sourceType === "category" && sec.categorySlug
                                        ? ` (${sec.categorySlug})`
                                        : ""
                                    }`
                                  : ""}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setHomeSections((prev) => reorderList(prev, idx, idx - 1))
                            }
                            disabled={idx === 0}
                            title="Move Up"
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setHomeSections((prev) => reorderList(prev, idx, idx + 1))
                            }
                            disabled={idx === homeSections.length - 1}
                            title="Move Down"
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateSectionField(sec.id, { isVisible: !sec.isVisible })
                            }
                            title={sec.isVisible ? "Hide section" : "Show section"}
                            className={`p-1.5 rounded border cursor-pointer ${
                              sec.isVisible
                                ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                                : "border-slate-200 bg-slate-100 text-slate-400 dark:bg-slate-800"
                            }`}
                          >
                            {sec.isVisible ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSectionId(isExpanded ? null : sec.id)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] text-xs font-semibold cursor-pointer"
                          >
                            Configure
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setHomeSections((prev) => prev.filter((s) => s.id !== sec.id))
                            }
                            title="Remove section"
                            className="p-1.5 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Expanded Configuration */}
                      {isExpanded && (
                        <div className="p-4 border-t border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#181b24] space-y-4 text-xs">
                          {(sec.type === "hero" ||
                            sec.type === "featured_categories" ||
                            sec.type === "promo_banner") && (
                            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded bg-slate-50 dark:bg-[#12141c] border border-slate-200 dark:border-slate-800">
                              <span className="text-slate-600 dark:text-slate-300">
                                Edit images, copy, and items for this section in its dedicated tab.
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveTab(
                                    sec.type === "featured_categories" ? "categories" : "banners"
                                  )
                                }
                                className="px-3 py-1.5 rounded bg-teal-600 text-white font-semibold cursor-pointer"
                              >
                                Open Editor Tab →
                              </button>
                            </div>
                          )}

                          {(sec.type === "product_slider" || sec.type === "curated_tabs") && (
                            <div className="space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <div>
                                  <label className="block font-semibold mb-1">Eyebrow / Subtitle</label>
                                  <input
                                    type="text"
                                    value={sec.subtitle || ""}
                                    onChange={(e) =>
                                      updateSectionField(sec.id, { subtitle: e.target.value })
                                    }
                                    placeholder="e.g. POPULAR ESSENTIALS"
                                    className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                  />
                                </div>
                                <div>
                                  <label className="block font-semibold mb-1">Section Title</label>
                                  <input
                                    type="text"
                                    value={sec.title || ""}
                                    onChange={(e) =>
                                      updateSectionField(sec.id, { title: e.target.value })
                                    }
                                    placeholder="e.g. Trending Now"
                                    className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                  />
                                </div>
                                {sec.type === "product_slider" && (
                                  <div>
                                    <label className="block font-semibold mb-1">Product Source</label>
                                    <select
                                      value={sec.sourceType || "trending"}
                                      onChange={(e) =>
                                        updateSectionField(sec.id, {
                                          sourceType: e.target.value as TCmsProductSourceType,
                                        })
                                      }
                                      className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                    >
                                      <option value="trending">Trending Products</option>
                                      <option value="new_arrivals">New Arrivals</option>
                                      <option value="best_sellers">Best Sellers</option>
                                      <option value="featured">Featured Products</option>
                                      <option value="category">Specific Category</option>
                                      <option value="custom">Custom Hand-Picked Products</option>
                                    </select>
                                  </div>
                                )}
                              </div>

                              {sec.type === "product_slider" && (
                                <>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                    <div className="sm:col-span-2">
                                      <label className="block font-semibold mb-1">Description</label>
                                      <input
                                        type="text"
                                        value={sec.description || ""}
                                        onChange={(e) =>
                                          updateSectionField(sec.id, {
                                            description: e.target.value,
                                          })
                                        }
                                        placeholder="Short section tagline..."
                                        className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block font-semibold mb-1">View All Label</label>
                                      <input
                                        type="text"
                                        value={sec.viewAllLabel || ""}
                                        onChange={(e) =>
                                          updateSectionField(sec.id, {
                                            viewAllLabel: e.target.value,
                                          })
                                        }
                                        placeholder="View All"
                                        className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block font-semibold mb-1">View All URL</label>
                                      <input
                                        type="text"
                                        value={sec.viewAllHref || ""}
                                        onChange={(e) =>
                                          updateSectionField(sec.id, {
                                            viewAllHref: e.target.value,
                                          })
                                        }
                                        placeholder="/products"
                                        className="w-full px-3 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                      />
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    <div>
                                      <label className="block font-semibold mb-1">Background</label>
                                      <select
                                        value={sec.sectionBg || "white"}
                                        onChange={(e) =>
                                          updateSectionField(sec.id, {
                                            sectionBg: e.target.value as "white" | "gray",
                                          })
                                        }
                                        className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                      >
                                        <option value="white">White</option>
                                        <option value="gray">Soft Gray (#fafafa)</option>
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block font-semibold mb-1">Max Products</label>
                                      <input
                                        type="number"
                                        min={1}
                                        max={30}
                                        value={sec.limit ?? 8}
                                        onChange={(e) =>
                                          updateSectionField(sec.id, {
                                            limit: Number(e.target.value) || 8,
                                          })
                                        }
                                        className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block font-semibold mb-1">Autoplay (ms)</label>
                                      <input
                                        type="number"
                                        min={1500}
                                        step={200}
                                        value={sec.autoPlayInterval ?? 4800}
                                        onChange={(e) =>
                                          updateSectionField(sec.id, {
                                            autoPlayInterval: Number(e.target.value) || 4800,
                                          })
                                        }
                                        className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                      />
                                    </div>
                                    <div className="flex items-end pb-1.5">
                                      <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={Boolean(sec.hasBorder)}
                                          onChange={(e) =>
                                            updateSectionField(sec.id, {
                                              hasBorder: e.target.checked,
                                            })
                                          }
                                        />
                                        Divider Border
                                      </label>
                                    </div>
                                  </div>

                                  {sec.sourceType === "category" && (
                                    <div>
                                      <label className="block font-semibold mb-1">
                                        Select Target Category
                                      </label>
                                      <select
                                        value={sec.categorySlug || ""}
                                        onChange={(e) => {
                                          const slug = e.target.value;
                                          const matched = catalogCategories.find(
                                            (c) => c.slug === slug
                                          );
                                          updateSectionField(sec.id, {
                                            categorySlug: slug,
                                            viewAllHref: slug ? `/categories/${slug}` : "/products",
                                            ...(matched && !sec.title
                                              ? { title: matched.name }
                                              : {}),
                                          });
                                        }}
                                        className="w-full sm:w-80 px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                      >
                                        <option value="">Choose category...</option>
                                        {catalogCategories.map((c) => (
                                          <option key={c._id} value={c.slug}>
                                            {c.name} ({c.slug})
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  )}

                                  {sec.sourceType === "custom" && (
                                    <div className="space-y-2 p-3 rounded border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#12141c]">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-semibold">
                                          Pick Products ({(sec.productIds || []).length} selected)
                                        </span>
                                        <input
                                          type="text"
                                          value={productPickerQuery}
                                          onChange={(e) => setProductPickerQuery(e.target.value)}
                                          placeholder="Search products..."
                                          className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                                        />
                                      </div>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pt-1">
                                        {catalogProducts
                                          .filter(
                                            (p) =>
                                              !productPickerQuery.trim() ||
                                              p.name
                                                .toLowerCase()
                                                .includes(productPickerQuery.toLowerCase())
                                          )
                                          .map((p) => {
                                            const chosen = (sec.productIds || []).includes(p._id);
                                            return (
                                              <label
                                                key={p._id}
                                                className={`flex items-center gap-2 p-2 rounded border cursor-pointer ${
                                                  chosen
                                                    ? "border-teal-500 bg-teal-50/60 dark:bg-teal-950/30"
                                                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                                                }`}
                                              >
                                                <input
                                                  type="checkbox"
                                                  checked={chosen}
                                                  onChange={(e) => {
                                                    const curr = sec.productIds || [];
                                                    const next = e.target.checked
                                                      ? [...curr, p._id]
                                                      : curr.filter((pid) => pid !== p._id);
                                                    updateSectionField(sec.id, { productIds: next });
                                                  }}
                                                />
                                                {p.images?.[0] && (
                                                  <img
                                                    src={p.images[0]}
                                                    alt={p.name}
                                                    className="w-7 h-7 rounded object-cover shrink-0"
                                                  />
                                                )}
                                                <span className="truncate font-medium">{p.name}</span>
                                              </label>
                                            );
                                          })}
                                      </div>
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          )}

                          {sec.type === "social_gallery" && (
                            <div className="space-y-4">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                <div>
                                  <label className="block font-semibold mb-1">Eyebrow Label</label>
                                  <input
                                    type="text"
                                    value={sec.subtitle || ""}
                                    onChange={(e) =>
                                      updateSectionField(sec.id, { subtitle: e.target.value })
                                    }
                                    placeholder="Community Lookbook"
                                    className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                  />
                                </div>
                                <div>
                                  <label className="block font-semibold mb-1">Section Title</label>
                                  <input
                                    type="text"
                                    value={sec.title || ""}
                                    onChange={(e) =>
                                      updateSectionField(sec.id, { title: e.target.value })
                                    }
                                    placeholder="Styled By The Community"
                                    className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                  />
                                </div>
                                <div>
                                  <label className="block font-semibold mb-1">Social Handle</label>
                                  <input
                                    type="text"
                                    value={sec.socialHandle || ""}
                                    onChange={(e) =>
                                      updateSectionField(sec.id, { socialHandle: e.target.value })
                                    }
                                    placeholder="@ARVYNO_BD"
                                    className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                  />
                                </div>
                                <div>
                                  <label className="block font-semibold mb-1">Social Profile URL</label>
                                  <input
                                    type="text"
                                    value={sec.socialUrl || ""}
                                    onChange={(e) =>
                                      updateSectionField(sec.id, { socialUrl: e.target.value })
                                    }
                                    placeholder="https://instagram.com/..."
                                    className="w-full px-3 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                  />
                                </div>
                              </div>

                              <div className="flex items-center justify-between">
                                <span className="font-semibold">
                                  Lookbook Cards ({(sec.lookbookItems || []).length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSectionField(sec.id, {
                                      lookbookItems: [
                                        ...(sec.lookbookItems || []),
                                        {
                                          id: `lb-${Date.now()}`,
                                          image: "/images/banners/banner-1.png",
                                          handle: sec.socialHandle || "@store",
                                          caption: "Featured look",
                                          href: "/products",
                                        },
                                      ],
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" /> Add Lookbook Card
                                </button>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {(sec.lookbookItems || []).map((lb, lbIdx) => (
                                  <div
                                    key={lb.id}
                                    className="p-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#12141c] flex gap-3 items-start"
                                  >
                                    <label className="relative w-16 h-16 rounded overflow-hidden border border-slate-300 dark:border-slate-700 bg-white shrink-0 cursor-pointer group">
                                      <img
                                        src={lb.image}
                                        alt={lb.caption || "Lookbook"}
                                        className="w-full h-full object-cover"
                                      />
                                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[9px] font-semibold">
                                        {uploadingKey === `lb-${lb.id}` ? "..." : "Upload"}
                                      </div>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={async (e) => {
                                          const file = e.target.files?.[0];
                                          if (!file) return;
                                          const url = await handleCloudinaryUpload(
                                            file,
                                            `lb-${lb.id}`,
                                            lb.image
                                          );
                                          if (url) {
                                            const nextItems = (sec.lookbookItems || []).map(
                                              (item, i) =>
                                                i === lbIdx ? { ...item, image: url } : item
                                            );
                                            updateSectionField(sec.id, { lookbookItems: nextItems });
                                          }
                                        }}
                                      />
                                    </label>
                                    <div className="flex-1 space-y-1.5">
                                      <div className="flex gap-1.5">
                                        <input
                                          type="text"
                                          value={lb.handle || ""}
                                          onChange={(e) => {
                                            const nextItems = (sec.lookbookItems || []).map(
                                              (item, i) =>
                                                i === lbIdx
                                                  ? { ...item, handle: e.target.value }
                                                  : item
                                            );
                                            updateSectionField(sec.id, { lookbookItems: nextItems });
                                          }}
                                          placeholder="@handle"
                                          className="w-1/2 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                                        />
                                        <input
                                          type="text"
                                          value={lb.href || ""}
                                          onChange={(e) => {
                                            const nextItems = (sec.lookbookItems || []).map(
                                              (item, i) =>
                                                i === lbIdx ? { ...item, href: e.target.value } : item
                                            );
                                            updateSectionField(sec.id, { lookbookItems: nextItems });
                                          }}
                                          placeholder="/products"
                                          className="w-1/2 px-2 py-1 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                                        />
                                      </div>
                                      <div className="flex gap-1.5 items-center">
                                        <input
                                          type="text"
                                          value={lb.caption || ""}
                                          onChange={(e) => {
                                            const nextItems = (sec.lookbookItems || []).map(
                                              (item, i) =>
                                                i === lbIdx
                                                  ? { ...item, caption: e.target.value }
                                                  : item
                                            );
                                            updateSectionField(sec.id, { lookbookItems: nextItems });
                                          }}
                                          placeholder="Lookbook caption..."
                                          className="flex-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateSectionField(sec.id, {
                                              lookbookItems: (sec.lookbookItems || []).filter(
                                                (_, i) => i !== lbIdx
                                              ),
                                            })
                                          }
                                          className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: TRY THE LOOK RUNWAY HERO */}
          {activeTab === "runway" && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#0c6760]" />
                      Try the Look — 3D Runway Hero Manager
                    </h2>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Upload model outfit photos, choose worn items (T-Shirt, Pant, Sneaker, etc.) from your real product catalog, and click the photo to position hotspot pins.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={runwayHero.enabled}
                        onChange={(e) =>
                          setRunwayHero((prev) => ({ ...prev, enabled: e.target.checked }))
                        }
                        className="accent-[#0c6760]"
                      />
                      Enable Runway Hero
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        const lookId = `look-${Date.now()}`;
                        const firstThree = [
                          {
                            id: `item-${Date.now()}-1`,
                            slotLabel: "T-Shirt",
                            productId: catalogProducts[0]?._id || "",
                            productSlug: catalogProducts[0]?.slug || "",
                            pinX: 48,
                            pinY: 38,
                            tag: "New",
                          },
                          {
                            id: `item-${Date.now()}-2`,
                            slotLabel: "Pant",
                            productId: catalogProducts[1]?._id || "",
                            productSlug: catalogProducts[1]?.slug || "",
                            pinX: 47,
                            pinY: 64,
                            tag: "",
                          },
                          {
                            id: `item-${Date.now()}-3`,
                            slotLabel: "Sneaker",
                            productId: catalogProducts[2]?._id || "",
                            productSlug: catalogProducts[2]?.slug || "",
                            pinX: 45,
                            pinY: 92,
                            tag: "",
                          },
                        ];
                        const newLook: ICmsRunwayLook = {
                          id: lookId,
                          name: `Look ${(runwayHero.looks?.length || 0) + 1}`,
                          modelImage: "/images/banners/banner-1.png",
                          modelImageAlt: "Runway Look",
                          bundleDiscountPercent: 10,
                          items: firstThree,
                          order: runwayHero.looks?.length || 0,
                          isActive: true,
                        };
                        setRunwayHero((prev) => ({
                          ...prev,
                          looks: [...(prev.looks || []), newLook],
                        }));
                        setActivePinTarget({ lookId, itemId: firstThree[0].id });
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Model Look
                    </button>
                  </div>
                </div>

                {/* Runway Hero Global Options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold mb-1">Hero Headline</label>
                    <input
                      type="text"
                      value={runwayHero.title}
                      onChange={(e) =>
                        setRunwayHero((prev) => ({ ...prev, title: e.target.value }))
                      }
                      placeholder="Try the Look."
                      className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="block font-semibold mb-1">Hero Subtitle</label>
                    <input
                      type="text"
                      value={runwayHero.subtitle || ""}
                      onChange={(e) =>
                        setRunwayHero((prev) => ({ ...prev, subtitle: e.target.value }))
                      }
                      placeholder="Styled head to toe with real catalog pieces."
                      className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Autoplay Speed (ms)</label>
                    <input
                      type="number"
                      min={2000}
                      max={15000}
                      step={500}
                      value={runwayHero.autoplaySpeed ?? 5000}
                      onChange={(e) =>
                        setRunwayHero((prev) => ({
                          ...prev,
                          autoplaySpeed: Number(e.target.value) || 5000,
                        }))
                      }
                      className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                    />
                  </div>
                  <div className="flex items-end gap-3">
                    <div className="flex-1">
                      <label className="block font-semibold mb-1">Accent Color</label>
                      <input
                        type="color"
                        value={runwayHero.accentColor || "#3b0305"}
                        onChange={(e) =>
                          setRunwayHero((prev) => ({ ...prev, accentColor: e.target.value }))
                        }
                        className="h-8 w-full rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                      />
                    </div>
                    <label className="inline-flex items-center gap-1.5 pb-1.5 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={runwayHero.autoplay}
                        onChange={(e) =>
                          setRunwayHero((prev) => ({ ...prev, autoplay: e.target.checked }))
                        }
                        className="accent-[#0c6760]"
                      />
                      Autoplay
                    </label>
                  </div>
                </div>

                {/* Looks List */}
                {(runwayHero.looks || []).length === 0 ? (
                  <div className="py-12 px-4 text-center rounded-md border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-[#12141c] space-y-3">
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      No custom Runway Looks added yet
                    </p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Click &ldquo;Add Model Look&rdquo; above to upload your full-body model image and assign real T-Shirt, Pant, Sneaker, or other products from your catalog. While no active Runway Looks are published, your storefront displays your Hero Banners carousel.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {runwayHero.looks.map((look, lIdx) => {
                      const activeItemIdForLook =
                        activePinTarget?.lookId === look.id
                          ? activePinTarget.itemId
                          : look.items[0]?.id || "";

                      const updateLook = (patch: Partial<ICmsRunwayLook>) => {
                        setRunwayHero((prev) => ({
                          ...prev,
                          looks: prev.looks.map((lk) =>
                            lk.id === look.id ? { ...lk, ...patch } : lk
                          ),
                        }));
                      };

                      const updatePinItem = (
                        itemId: string,
                        patch: Partial<ICmsRunwayPinItem>
                      ) => {
                        updateLook({
                          items: look.items.map((it) =>
                            it.id === itemId ? { ...it, ...patch } : it
                          ),
                        });
                      };

                      return (
                        <div
                          key={look.id}
                          className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#12141c] p-4 space-y-4"
                        >
                          {/* Look Card Header */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="px-2 py-0.5 rounded bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-mono text-[11px] font-bold">
                                #{lIdx + 1}
                              </span>
                              <input
                                type="text"
                                value={look.name}
                                onChange={(e) => updateLook({ name: e.target.value })}
                                placeholder="Look Name (e.g. The City Edit)"
                                className="px-3 py-1 text-xs font-bold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                              />
                              <div className="flex items-center gap-1.5 text-xs">
                                <span className="text-slate-400">Bundle Discount %:</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={80}
                                  value={look.bundleDiscountPercent ?? 10}
                                  onChange={(e) =>
                                    updateLook({
                                      bundleDiscountPercent: Number(e.target.value) || 0,
                                    })
                                  }
                                  className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                                />
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={lIdx === 0}
                                onClick={() =>
                                  setRunwayHero((prev) => ({
                                    ...prev,
                                    looks: reorderList(prev.looks, lIdx, lIdx - 1),
                                  }))
                                }
                                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={lIdx === runwayHero.looks.length - 1}
                                onClick={() =>
                                  setRunwayHero((prev) => ({
                                    ...prev,
                                    looks: reorderList(prev.looks, lIdx, lIdx + 1),
                                  }))
                                }
                                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <label className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={look.isActive}
                                  onChange={(e) => updateLook({ isActive: e.target.checked })}
                                  className="accent-[#0c6760]"
                                />
                                Active
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  if (look.modelImage.includes("res.cloudinary.com")) {
                                    setDeletedImages((prev) => [...prev, look.modelImage]);
                                  }
                                  setRunwayHero((prev) => ({
                                    ...prev,
                                    looks: prev.looks.filter((lk) => lk.id !== look.id),
                                  }));
                                }}
                                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                            {/* Left: Interactive Model Photo & Pin Placer */}
                            <div className="lg:col-span-4 space-y-2.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-700 dark:text-slate-200">
                                  Model Outfit Photo
                                </span>
                                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0c6760] text-white text-[11px] font-semibold cursor-pointer">
                                  <ImagePlus className="w-3 h-3" />
                                  {uploadingKey === `runway-${look.id}`
                                    ? "Uploading..."
                                    : "Upload Model Photo"}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      const url = await handleCloudinaryUpload(
                                        file,
                                        `runway-${look.id}`,
                                        look.modelImage
                                      );
                                      if (url) updateLook({ modelImage: url });
                                    }}
                                  />
                                </label>
                              </div>

                              {/* Interactive Click-to-Position Hotspot Canvas */}
                              <div
                                className="relative aspect-[9/16] max-h-[420px] w-full mx-auto rounded-md overflow-hidden border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#181b24] cursor-crosshair select-none"
                                onClick={(e) => {
                                  if (!activeItemIdForLook) return;
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const xPct = Math.round(
                                    ((e.clientX - rect.left) / rect.width) * 100
                                  );
                                  const yPct = Math.round(
                                    ((e.clientY - rect.top) / rect.height) * 100
                                  );
                                  updatePinItem(activeItemIdForLook, {
                                    pinX: Math.max(0, Math.min(100, xPct)),
                                    pinY: Math.max(0, Math.min(100, yPct)),
                                  });
                                }}
                                title="Click anywhere on photo to place the active piece pin"
                              >
                                <img
                                  src={look.modelImage || "/images/banners/banner-1.png"}
                                  alt={look.name}
                                  className="w-full h-full object-contain pointer-events-none"
                                />
                                {look.items.map((item, idx) => {
                                  const isSelectedPin = activeItemIdForLook === item.id;
                                  return (
                                    <button
                                      key={item.id}
                                      type="button"
                                      onClick={(ev) => {
                                        ev.stopPropagation();
                                        setActivePinTarget({
                                          lookId: look.id,
                                          itemId: item.id,
                                        });
                                      }}
                                      style={{
                                        left: `${item.pinX}%`,
                                        top: `${item.pinY}%`,
                                      }}
                                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shadow-md transition ${
                                        isSelectedPin
                                          ? "bg-[#3b0305] text-white ring-4 ring-[#3b0305]/30 scale-115"
                                          : "bg-white text-slate-900 border border-slate-300"
                                      }`}
                                      title={`Pin ${idx + 1}: ${item.slotLabel}`}
                                    >
                                      {idx + 1}
                                    </button>
                                  );
                                })}
                              </div>

                              <p className="text-[10px] text-center text-slate-400">
                                Select a piece on the right, then click anywhere on the model photo to set its pin spot.
                              </p>

                              <input
                                type="text"
                                value={look.modelImage}
                                onChange={(e) => updateLook({ modelImage: e.target.value })}
                                placeholder="Or paste transparent/portrait image URL..."
                                className="w-full px-2.5 py-1.5 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                              />
                            </div>

                            {/* Right: Worn Dress Items (T-Shirt, Pant, Sneaker, etc.) */}
                            <div className="lg:col-span-8 space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                  Model Worn Dress &amp; Products ({look.items.length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newItemId = `item-${Date.now()}`;
                                    const newPin: ICmsRunwayPinItem = {
                                      id: newItemId,
                                      slotLabel: "Accessory",
                                      productId: "",
                                      productSlug: "",
                                      pinX: 50,
                                      pinY: 50,
                                      tag: "",
                                    };
                                    updateLook({ items: [...look.items, newPin] });
                                    setActivePinTarget({ lookId: look.id, itemId: newItemId });
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" /> Add Piece
                                </button>
                              </div>

                              <div className="space-y-3">
                                {look.items.map((item, pIdx) => {
                                  const isSelectedPin = activeItemIdForLook === item.id;
                                  const matchedProd = catalogProducts.find(
                                    (p) =>
                                      p._id === item.productId || p.slug === item.productSlug
                                  );

                                  return (
                                    <div
                                      key={item.id}
                                      onClick={() =>
                                        setActivePinTarget({ lookId: look.id, itemId: item.id })
                                      }
                                      className={`p-3 rounded-md border text-xs space-y-2.5 cursor-pointer transition ${
                                        isSelectedPin
                                          ? "border-[#0c6760] bg-white dark:bg-[#181b24] ring-1 ring-[#0c6760]/30"
                                          : "border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-[#181b24]/70"
                                      }`}
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                          <span
                                            className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                                              isSelectedPin
                                                ? "bg-[#3b0305] text-white"
                                                : "bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100"
                                            }`}
                                          >
                                            {pIdx + 1}
                                          </span>
                                          <span className="font-bold text-slate-800 dark:text-slate-100">
                                            Pin #{pIdx + 1} — {item.slotLabel || "Piece"}
                                          </span>
                                          {isSelectedPin && (
                                            <span className="text-[10px] text-[#0c6760] font-semibold">
                                              (Active on photo)
                                            </span>
                                          )}
                                        </div>

                                        <button
                                          type="button"
                                          onClick={(ev) => {
                                            ev.stopPropagation();
                                            updateLook({
                                              items: look.items.filter((x) => x.id !== item.id),
                                            });
                                          }}
                                          className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                                          title="Remove piece"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>

                                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                        {/* Wear Dress Slot (T-Shirt, Pant, Sneaker...) */}
                                        <div className="sm:col-span-4">
                                          <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                                            Wear Dress Slot
                                          </label>
                                          <select
                                            value={
                                              WEAR_SLOT_PRESETS.includes(item.slotLabel)
                                                ? item.slotLabel
                                                : "Custom"
                                            }
                                            onChange={(e) => {
                                              if (e.target.value !== "Custom") {
                                                updatePinItem(item.id, {
                                                  slotLabel: e.target.value,
                                                });
                                              }
                                            }}
                                            className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                          >
                                            {WEAR_SLOT_PRESETS.map((preset) => (
                                              <option key={preset} value={preset}>
                                                {preset}
                                              </option>
                                            ))}
                                            <option value="Custom">Custom...</option>
                                          </select>
                                        </div>

                                        {/* Select Real Product from DB */}
                                        <div className="sm:col-span-8">
                                          <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                                            Assign Real Catalog Product
                                          </label>
                                          <select
                                            value={item.productId || ""}
                                            onChange={(e) => {
                                              const prod = catalogProducts.find(
                                                (p) => p._id === e.target.value
                                              );
                                              updatePinItem(item.id, {
                                                productId: prod?._id || "",
                                                productSlug: prod?.slug || "",
                                              });
                                            }}
                                            className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                          >
                                            <option value="">
                                              — Select product from database ({catalogProducts.length}) —
                                            </option>
                                            {catalogProducts.map((p) => (
                                              <option key={p._id} value={p._id}>
                                                {p.name} — ৳{p.price} ({p.category || "Product"})
                                              </option>
                                            ))}
                                          </select>
                                        </div>

                                        {/* Custom slot label if needed + Pin Coordinates + Tag */}
                                        <div className="sm:col-span-4">
                                          <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                                            Custom Label
                                          </label>
                                          <input
                                            type="text"
                                            value={item.slotLabel}
                                            onChange={(e) =>
                                              updatePinItem(item.id, {
                                                slotLabel: e.target.value,
                                              })
                                            }
                                            placeholder="T-Shirt / Pant / Sneaker"
                                            className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                          />
                                        </div>

                                        <div className="sm:col-span-4">
                                          <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                                            Badge Tag (optional)
                                          </label>
                                          <input
                                            type="text"
                                            value={item.tag || ""}
                                            onChange={(e) =>
                                              updatePinItem(item.id, { tag: e.target.value })
                                            }
                                            placeholder="e.g. New / Drop"
                                            className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                          />
                                        </div>

                                        <div className="sm:col-span-2">
                                          <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                                            Pin X %
                                          </label>
                                          <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={item.pinX}
                                            onChange={(e) =>
                                              updatePinItem(item.id, {
                                                pinX: Math.max(
                                                  0,
                                                  Math.min(100, Number(e.target.value) || 0)
                                                ),
                                              })
                                            }
                                            className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                          />
                                        </div>

                                        <div className="sm:col-span-2">
                                          <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                                            Pin Y %
                                          </label>
                                          <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={item.pinY}
                                            onChange={(e) =>
                                              updatePinItem(item.id, {
                                                pinY: Math.max(
                                                  0,
                                                  Math.min(100, Number(e.target.value) || 0)
                                                ),
                                              })
                                            }
                                            className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                                          />
                                        </div>
                                      </div>

                                      {/* Real Product Preview Strip */}
                                      {matchedProd && (
                                        <div className="flex items-center gap-3 p-2 rounded bg-slate-50 dark:bg-[#12141c] border border-slate-200/80 dark:border-slate-800">
                                          <img
                                            src={
                                              matchedProd.images?.[0] ||
                                              "/images/banners/banner-1.png"
                                            }
                                            alt={matchedProd.name}
                                            className="w-9 h-11 object-cover rounded border border-slate-200"
                                          />
                                          <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                                              {matchedProd.name}
                                            </p>
                                            <p className="text-[10px] text-slate-400">
                                              ৳{matchedProd.price} • Stock: {matchedProd.stock}
                                              {matchedProd.sizes?.length
                                                ? ` • Sizes: ${matchedProd.sizes.join(", ")}`
                                                : ""}
                                            </p>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: NAVBAR & BRANDING */}
          {activeTab === "navbar" && (
            <div className="space-y-6">
              <div className="rounded-md overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xs">
                {announcementEnabled && (
                  <div className="bg-[#280203] text-white/90 text-[10px] font-medium tracking-wider py-1 px-3 text-center uppercase truncate">
                    {announcementText || "Announcement bar text"}
                  </div>
                )}
                <div className="bg-[#3b0305] text-white px-5 py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={brandName}
                        className="h-7 w-auto object-contain rounded bg-white/10 p-0.5"
                      />
                    ) : (
                      <span className="font-bold tracking-widest text-sm">{brandName || "BRAND"}</span>
                    )}
                  </div>
                  <div className="hidden sm:block text-[11px] text-white/80">
                    Call Us Now: <span className="font-semibold text-white">{phone || "—"}</span>
                  </div>
                </div>
                <div className="bg-[#330204] border-t border-white/15 px-5 py-2 flex items-center gap-4 overflow-x-auto">
                  {navItems
                    .filter((i) => i.isVisible)
                    .map((item) => (
                      <span
                        key={item.id}
                        className="text-[10px] uppercase tracking-wider text-white/90 font-medium whitespace-nowrap"
                      >
                        {item.label}
                      </span>
                    ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-4">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
                    Header Branding &amp; Announcement
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Brand Name</label>
                      <input
                        type="text"
                        value={brandName}
                        onChange={(e) => setBrandName(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Support Phone</label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="01327-357894"
                        className="w-full px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Tagline</label>
                    <input
                      type="text"
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      placeholder="WEAR YOUR IDENTITY."
                      className="w-full px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold">Website Logo</label>
                      <span className="text-[10px] text-slate-400">Cloudinary: erp/cms</span>
                    </div>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const uploaded = await handleCloudinaryUpload(file, "logo", logoUrl);
                        if (uploaded) setLogoUrl(uploaded);
                      }}
                    />
                    <div className="flex items-center gap-3 p-3 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#12141c]">
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt="Logo"
                          className="h-12 w-24 object-contain rounded bg-[#3b0305] p-1.5 shrink-0"
                        />
                      ) : (
                        <div className="h-12 w-24 rounded bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-[10px] text-slate-500">
                          No Logo
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          disabled={uploadingKey === "logo"}
                          className="px-3 py-1.5 text-xs font-semibold rounded bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer"
                        >
                          {uploadingKey === "logo" ? "Uploading..." : "Upload Logo"}
                        </button>
                        {logoUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              if (logoUrl.includes("res.cloudinary.com")) {
                                setDeletedImages((prev) => Array.from(new Set([...prev, logoUrl])));
                              }
                              setLogoUrl("");
                            }}
                            className="px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold flex items-center gap-1.5">
                        <Megaphone className="w-3.5 h-3.5 text-teal-600" />
                        Top Announcement Bar
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={announcementEnabled}
                          onChange={(e) => setAnnouncementEnabled(e.target.checked)}
                        />
                        Enabled
                      </label>
                    </div>
                    <input
                      type="text"
                      value={announcementText}
                      onChange={(e) => setAnnouncementText(e.target.value)}
                      placeholder="FREE EXPRESS DELIVERY ON ORDERS OVER ৳3,000..."
                      className="w-full px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                    />
                  </div>
                </div>

                <div className="lg:col-span-7 bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        Navbar Menu Items ({navItems.length})
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        Drag rows to reorder storefront navigation links
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSyncNavFromCategories}
                      className="px-3 py-1.5 text-xs font-semibold rounded-md border border-teal-500/40 text-teal-700 dark:text-teal-300 bg-teal-50/50 dark:bg-teal-950/30 hover:bg-teal-50 cursor-pointer"
                    >
                      + Sync from Categories
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={newNavLabel}
                      onChange={(e) => setNewNavLabel(e.target.value)}
                      placeholder="Menu label (e.g. Watches)"
                      className="sm:col-span-4 px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                    />
                    <input
                      type="text"
                      value={newNavHref}
                      onChange={(e) => setNewNavHref(e.target.value)}
                      placeholder="URL (e.g. /categories/watches)"
                      className="sm:col-span-6 px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleAddNavLink}
                      className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>

                  <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                    {navItems.map((item, idx) => (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={() => setDragNavIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragNavIdx !== null) {
                            setNavItems((prev) => reorderList(prev, dragNavIdx, idx));
                          }
                          setDragNavIdx(null);
                        }}
                        className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2.5 rounded-md border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#12141c]"
                      >
                        <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />
                        <span className="text-[11px] font-mono text-slate-400 w-5">
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) =>
                            setNavItems((prev) =>
                              prev.map((n, i) =>
                                i === idx ? { ...n, label: e.target.value } : n
                              )
                            )
                          }
                          className="flex-1 min-w-[110px] px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                        />
                        <input
                          type="text"
                          value={item.href}
                          onChange={(e) =>
                            setNavItems((prev) =>
                              prev.map((n, i) => (i === idx ? { ...n, href: e.target.value } : n))
                            )
                          }
                          className="flex-1 min-w-[140px] px-2.5 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setNavItems((prev) =>
                              prev.map((n, i) =>
                                i === idx ? { ...n, isVisible: !n.isVisible } : n
                              )
                            )
                          }
                          className={`p-1.5 rounded border cursor-pointer ${
                            item.isVisible
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                              : "border-slate-200 bg-slate-100 text-slate-400 dark:bg-slate-800"
                          }`}
                        >
                          {item.isVisible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setNavItems((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HERO & PROMO BANNERS */}
          {activeTab === "banners" && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Hero Banner Slides ({heroBanners.length})
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Drag slides to reorder carousel sequence. Images upload to Cloudinary (<code className="font-mono">erp/cms</code>).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddHeroSlide}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Hero Slide
                  </button>
                </div>

                <div className="space-y-4">
                  {heroBanners.map((slide, idx) => (
                    <div
                      key={slide.id}
                      draggable
                      onDragStart={() => setDragHeroIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragHeroIdx !== null) {
                          setHeroBanners((prev) => reorderList(prev, dragHeroIdx, idx));
                        }
                        setDragHeroIdx(null);
                      }}
                      className="p-4 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#12141c] grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
                    >
                      <div className="lg:col-span-4 space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="inline-flex items-center gap-1.5">
                            <GripVertical className="w-4 h-4 text-slate-400 cursor-grab" />
                            Slide #{idx + 1}
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={slide.isActive}
                              onChange={(e) =>
                                setHeroBanners((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, isActive: e.target.checked } : s
                                  )
                                )
                              }
                            />
                            Active
                          </label>
                        </div>

                        <label
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={async (e) => {
                            e.preventDefault();
                            const file = e.dataTransfer.files?.[0];
                            if (!file) return;
                            const url = await handleCloudinaryUpload(
                              file,
                              `hero-${slide.id}`,
                              slide.image
                            );
                            if (url) {
                              setHeroBanners((prev) =>
                                prev.map((s, i) => (i === idx ? { ...s, image: url } : s))
                              );
                            }
                          }}
                          className="block relative aspect-[16/8] rounded-md overflow-hidden border border-dashed border-slate-300 dark:border-slate-700 bg-slate-900 cursor-pointer group"
                        >
                          <img
                            src={slide.image}
                            alt={slide.imageAlt || slide.headline}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center text-white text-xs font-semibold gap-1">
                            {uploadingKey === `hero-${slide.id}` ? (
                              <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                              <>
                                <ImagePlus className="w-5 h-5" />
                                <span>Drop or Click to Replace Banner</span>
                              </>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const url = await handleCloudinaryUpload(
                                file,
                                `hero-${slide.id}`,
                                slide.image
                              );
                              if (url) {
                                setHeroBanners((prev) =>
                                  prev.map((s, i) => (i === idx ? { ...s, image: url } : s))
                                );
                              }
                            }}
                          />
                        </label>
                      </div>

                      <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block font-semibold mb-1">Eyebrow Tagline</label>
                          <input
                            type="text"
                            value={slide.eyebrow || ""}
                            onChange={(e) =>
                              setHeroBanners((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, eyebrow: e.target.value } : s
                                )
                              )
                            }
                            className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Headline *</label>
                          <input
                            type="text"
                            value={slide.headline}
                            onChange={(e) =>
                              setHeroBanners((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, headline: e.target.value } : s
                                )
                              )
                            }
                            className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block font-semibold mb-1">Subtitle</label>
                          <input
                            type="text"
                            value={slide.subtitle || ""}
                            onChange={(e) =>
                              setHeroBanners((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, subtitle: e.target.value } : s
                                )
                              )
                            }
                            className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Primary Button Label &amp; URL</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={slide.ctaLabel || ""}
                              onChange={(e) =>
                                setHeroBanners((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, ctaLabel: e.target.value } : s
                                  )
                                )
                              }
                              placeholder="SHOP NOW"
                              className="w-1/2 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                            />
                            <input
                              type="text"
                              value={slide.ctaHref || ""}
                              onChange={(e) =>
                                setHeroBanners((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, ctaHref: e.target.value } : s
                                  )
                                )
                              }
                              placeholder="/products"
                              className="w-1/2 px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">Secondary Button Label &amp; URL</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={slide.secondaryLabel || ""}
                              onChange={(e) =>
                                setHeroBanners((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, secondaryLabel: e.target.value } : s
                                  )
                                )
                              }
                              placeholder="COLLECTIONS"
                              className="w-1/2 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                            />
                            <input
                              type="text"
                              value={slide.secondaryHref || ""}
                              onChange={(e) =>
                                setHeroBanners((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, secondaryHref: e.target.value } : s
                                  )
                                )
                              }
                              placeholder="/categories"
                              className="w-1/2 px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                            />
                          </div>
                        </div>
                        <div className="sm:col-span-2 flex items-center justify-between pt-1">
                          <input
                            type="text"
                            value={slide.imageAlt || ""}
                            onChange={(e) =>
                              setHeroBanners((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, imageAlt: e.target.value } : s
                                )
                              )
                            }
                            placeholder="Banner SEO Alt Text"
                            className="w-2/3 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveHeroSlide(slide)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded cursor-pointer font-semibold"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove Slide
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Promotional Mid-Page Banner
                  </h2>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={promoBanner.isActive}
                      onChange={(e) =>
                        setPromoBanner((prev) => ({ ...prev, isActive: e.target.checked }))
                      }
                    />
                    Show Promo Banner
                  </label>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start text-xs">
                  <div className="lg:col-span-4 space-y-2">
                    <input
                      ref={promoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = await handleCloudinaryUpload(file, "promo", promoBanner.image);
                        if (url) setPromoBanner((prev) => ({ ...prev, image: url }));
                      }}
                    />
                    <div
                      onClick={() => promoInputRef.current?.click()}
                      className="relative aspect-[16/10] rounded-md overflow-hidden border border-dashed border-slate-300 dark:border-slate-700 bg-slate-900 cursor-pointer group"
                    >
                      {promoBanner.image ? (
                        <img
                          src={promoBanner.image}
                          alt={promoBanner.imageAlt || "Promo"}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/60">
                          Click to upload Promo Banner
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white font-semibold">
                        {uploadingKey === "promo" ? "Uploading..." : "Click to Replace Image"}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Badge Text</label>
                      <input
                        type="text"
                        value={promoBanner.badgeText || ""}
                        onChange={(e) =>
                          setPromoBanner((prev) => ({ ...prev, badgeText: e.target.value }))
                        }
                        className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Headline</label>
                      <input
                        type="text"
                        value={promoBanner.headline}
                        onChange={(e) =>
                          setPromoBanner((prev) => ({ ...prev, headline: e.target.value }))
                        }
                        className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold mb-1">Description</label>
                      <textarea
                        rows={2}
                        value={promoBanner.description || ""}
                        onChange={(e) =>
                          setPromoBanner((prev) => ({ ...prev, description: e.target.value }))
                        }
                        className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] resize-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Primary CTA &amp; Link</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={promoBanner.primaryCtaLabel || ""}
                          onChange={(e) =>
                            setPromoBanner((prev) => ({
                              ...prev,
                              primaryCtaLabel: e.target.value,
                            }))
                          }
                          className="w-1/2 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                        />
                        <input
                          type="text"
                          value={promoBanner.primaryCtaHref || ""}
                          onChange={(e) =>
                            setPromoBanner((prev) => ({
                              ...prev,
                              primaryCtaHref: e.target.value,
                            }))
                          }
                          className="w-1/2 px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Feature Pillars (comma-separated)</label>
                      <input
                        type="text"
                        value={(promoBanner.pillars || []).join(", ")}
                        onChange={(e) =>
                          setPromoBanner((prev) => ({
                            ...prev,
                            pillars: e.target.value
                              .split(",")
                              .map((p) => p.trim())
                              .filter(Boolean)
                              .slice(0, 4),
                          }))
                        }
                        className="w-full px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: FEATURED CATEGORIES */}
          {activeTab === "categories" && (
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Featured Storefront Categories ({featuredCategories.length})
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Control which categories appear in &ldquo;Shop By Collection&rdquo;, upload custom banner thumbnails, and drag to reorder
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSyncFeaturedCategories}
                    className="px-3 py-1.5 text-xs font-semibold rounded-md border border-teal-500/40 text-teal-700 dark:text-teal-300 bg-teal-50/50 dark:bg-teal-950/30 cursor-pointer"
                  >
                    + Sync from Categories
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFeaturedCategories((prev) => [
                        ...prev,
                        {
                          id: `feat-${Date.now()}`,
                          name: "New Collection",
                          slug: "new-collection",
                          image: "/images/banners/banner-1.png",
                          tagline: "Featured Essentials",
                          badge: "New",
                          startingPrice: 599,
                          order: prev.length,
                          isVisible: true,
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Card
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Section Eyebrow</label>
                  <input
                    type="text"
                    value={catEyebrow}
                    onChange={(e) => setCatEyebrow(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Section Title</label>
                  <input
                    type="text"
                    value={catTitle}
                    onChange={(e) => setCatTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showAllActiveCats}
                      onChange={(e) => setShowAllActiveCats(e.target.checked)}
                    />
                    Auto-include all active vendor categories
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {featuredCategories.map((cat, idx) => (
                  <div
                    key={cat.id}
                    draggable
                    onDragStart={() => setDragCatIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragCatIdx !== null) {
                        setFeaturedCategories((prev) => reorderList(prev, dragCatIdx, idx));
                      }
                      setDragCatIdx(null);
                    }}
                    className="p-3.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-[#12141c] flex gap-3.5 items-start text-xs"
                  >
                    <div className="flex flex-col items-center gap-2 shrink-0">
                      <GripVertical className="w-4 h-4 text-slate-400 cursor-grab" />
                      <label className="relative w-20 h-24 rounded overflow-hidden border border-slate-300 dark:border-slate-700 bg-white cursor-pointer group">
                        <img
                          src={cat.image || "/images/banners/banner-1.png"}
                          alt={cat.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[10px] font-semibold text-center p-1">
                          {uploadingKey === `cat-${cat.id}` ? "..." : "Upload"}
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const url = await handleCloudinaryUpload(
                              file,
                              `cat-${cat.id}`,
                              cat.image
                            );
                            if (url) {
                              setFeaturedCategories((prev) =>
                                prev.map((c, i) => (i === idx ? { ...c, image: url } : c))
                              );
                            }
                          }}
                        />
                      </label>
                    </div>

                    <div className="flex-1 space-y-2 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={cat.name}
                          onChange={(e) =>
                            setFeaturedCategories((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, name: e.target.value } : c))
                            )
                          }
                          placeholder="Category Name"
                          className="flex-1 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFeaturedCategories((prev) =>
                              prev.map((c, i) =>
                                i === idx ? { ...c, isVisible: !c.isVisible } : c
                              )
                            )
                          }
                          className={`p-1.5 rounded border cursor-pointer ${
                            cat.isVisible
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 text-slate-400"
                          }`}
                        >
                          {cat.isVisible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFeaturedCategories((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={cat.slug}
                          onChange={(e) =>
                            setFeaturedCategories((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, slug: e.target.value } : c))
                            )
                          }
                          placeholder="slug"
                          className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24] font-mono"
                        />
                        <input
                          type="text"
                          value={cat.badge || ""}
                          onChange={(e) =>
                            setFeaturedCategories((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, badge: e.target.value } : c))
                            )
                          }
                          placeholder="Badge (e.g. Hot)"
                          className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={cat.tagline || ""}
                          onChange={(e) =>
                            setFeaturedCategories((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, tagline: e.target.value } : c))
                            )
                          }
                          placeholder="Tagline"
                          className="col-span-2 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                        />
                        <input
                          type="number"
                          min={0}
                          value={cat.startingPrice ?? 0}
                          onChange={(e) =>
                            setFeaturedCategories((prev) =>
                              prev.map((c, i) =>
                                i === idx
                                  ? { ...c, startingPrice: Number(e.target.value) || 0 }
                                  : c
                              )
                            )
                          }
                          placeholder="From ৳"
                          className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#181b24]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: HOMEPAGE SEO */}
          {activeTab === "seo" && (
            <div className="bg-white dark:bg-[#181b24] rounded-md border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-4">
              <div className="pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Storefront Homepage SEO
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSeoMetaTitle(`${brandName || "ARVYNO"} — Official Online Store`);
                    setSeoMetaDescription(
                      `Shop authentic products from ${brandName || "ARVYNO"}. Fast nationwide Cash on Delivery across Bangladesh.`
                    );
                    toast.success("Generated homepage SEO defaults");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-teal-600 text-white cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Auto-Generate
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Homepage Meta Title</label>
                  <input
                    type="text"
                    value={seoMetaTitle}
                    onChange={(e) => setSeoMetaTitle(e.target.value)}
                    placeholder="ARVYNO — Official Store"
                    className="w-full px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Homepage Meta Description</label>
                  <textarea
                    rows={3}
                    value={seoMetaDescription}
                    onChange={(e) => setSeoMetaDescription(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#12141c] resize-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Open Graph Share Image</label>
                  <input
                    ref={ogInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = await handleCloudinaryUpload(file, "og", seoOgImage);
                      if (url) setSeoOgImage(url);
                    }}
                  />
                  <div className="flex items-center gap-3">
                    {seoOgImage && (
                      <img
                        src={seoOgImage}
                        alt="OG preview"
                        className="h-14 w-24 object-cover rounded border border-slate-200 dark:border-slate-700"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => ogInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-md border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                    >
                      {uploadingKey === "og" ? "Uploading..." : "Upload OG Image"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
