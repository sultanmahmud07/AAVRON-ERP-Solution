import { baseApi } from "@/redux/baseApi";

export type TCmsSectionType =
  | "hero"
  | "runway_hero"
  | "featured_categories"
  | "curated_tabs"
  | "product_slider"
  | "promo_banner"
  | "brand_statement"
  | "social_gallery"
  | "newsletter";

export interface ICmsRunwayPinItem {
  id: string;
  slotLabel: string;
  productId?: string;
  productSlug?: string;
  pinX: number;
  pinY: number;
  tag?: string;
}

export interface ICmsRunwayLook {
  id: string;
  name: string;
  modelImage: string;
  modelImageAlt?: string;
  bundleDiscountPercent?: number;
  items: ICmsRunwayPinItem[];
  order: number;
  isActive: boolean;
}

export interface ICmsRunwayHero {
  enabled: boolean;
  title: string;
  subtitle?: string;
  autoplay: boolean;
  autoplaySpeed: number;
  accentColor?: string;
  looks: ICmsRunwayLook[];
}

export type TCmsProductSourceType =
  | "trending"
  | "new_arrivals"
  | "best_sellers"
  | "featured"
  | "category"
  | "custom";

export interface ICmsLookbookItem {
  id: string;
  image: string;
  handle?: string;
  caption?: string;
  href?: string;
}

export interface ICmsHomeSection {
  id: string;
  type: TCmsSectionType;
  title?: string;
  subtitle?: string;
  description?: string;
  viewAllLabel?: string;
  viewAllHref?: string;
  sourceType?: TCmsProductSourceType;
  categorySlug?: string;
  productIds?: string[];
  limit?: number;
  sectionBg?: "white" | "gray";
  hasBorder?: boolean;
  autoPlayInterval?: number;
  socialHandle?: string;
  socialUrl?: string;
  lookbookItems?: ICmsLookbookItem[];
  order: number;
  isVisible: boolean;
}

export interface ICmsNavbarItem {
  id: string;
  label: string;
  href: string;
  order: number;
  isVisible: boolean;
  isExternal?: boolean;
}

export interface ICmsHeroBanner {
  id: string;
  eyebrow?: string;
  headline: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  image: string;
  imageAlt?: string;
  order: number;
  isActive: boolean;
}

export interface ICmsPromoBanner {
  isActive: boolean;
  badgeText?: string;
  headline: string;
  description?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  image: string;
  imageAlt?: string;
  pillars: string[];
}

export interface ICmsFeaturedCategory {
  id: string;
  categoryId?: string;
  name: string;
  slug: string;
  image: string;
  tagline?: string;
  badge?: string;
  startingPrice?: number;
  order: number;
  isVisible: boolean;
}

export interface ICmsData {
  _id?: string;
  vendor: string | { _id: string; name: string; slug: string; shortName?: string; logo?: string; phone?: string };
  branch?: string | { _id: string; branchName: string; branchCode: string };
  announcementBar: {
    enabled: boolean;
    text: string;
  };
  navbar: {
    brandName: string;
    tagline?: string;
    logo?: string;
    phone?: string;
    items: ICmsNavbarItem[];
  };
  heroBanners: ICmsHeroBanner[];
  promoBanner: ICmsPromoBanner;
  featuredCategories: {
    sectionEyebrow: string;
    sectionTitle: string;
    showAllActiveCategories: boolean;
    items: ICmsFeaturedCategory[];
  };
  runwayHero?: ICmsRunwayHero;
  homeSections?: ICmsHomeSection[];
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    ogImage?: string;
  };
  updatedAt?: string;
}

export const cmsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCms: builder.query({
      query: (params?: Record<string, string>) => ({
        url: "/cms",
        method: "GET",
        params,
      }),
      providesTags: ["CMS"],
    }),
    upsertCms: builder.mutation({
      query: (cmsPayload: Record<string, unknown>) => ({
        url: "/cms",
        method: "PUT",
        data: cmsPayload,
      }),
      invalidatesTags: ["CMS"],
    }),
    uploadCmsImage: builder.mutation({
      query: (fileData: FormData) => ({
        url: "/cms/upload",
        method: "POST",
        data: fileData,
      }),
    }),
  }),
});

export const {
  useGetCmsQuery,
  useUpsertCmsMutation,
  useUploadCmsImageMutation,
} = cmsApi;
