import { baseApi } from "@/redux/baseApi";

export interface IProductColorApiItem {
  name: string;
  hex: string;
  image?: string;
}

export interface IProductVariantApiItem {
  optionName: string;
  sku?: string;
  purchasePrice: number;
  salePrice: number;
  quantity: number;
}

export interface IProductApiItem {
  _id: string;
  name: string;
  slug: string;
  subtitle?: string;
  sku?: string;
  barcode?: string;
  model?: string;
  description?: string;
  shortDescription?: string;
  price: number;
  purchasePrice?: number;
  compareAtPrice?: number;
  category?: string;
  categorySlug?: string;
  subcategory?: string;
  subcategorySlug?: string;
  brand?: string | { _id: string; name: string; slug: string; logo?: string };
  brandName?: string;
  unit?: string;
  warehouse?: string | { _id: string; warehouseCode: string; name: string };
  warehouseName?: string;
  warehouseSection?: string;
  warehouseSubsection?: string;
  vendor?: string | { _id: string; name: string; slug: string; shortName?: string };
  branch?: string | { _id: string; branchName: string; branchCode: string };
  status?: "Active" | "Inactive" | "Draft";
  images: string[];
  colors?: IProductColorApiItem[];
  sizes?: string[];
  variants?: IProductVariantApiItem[];
  stock: number;
  alertQuantity?: number;
  taxType?: string;
  taxRate?: number;
  warrantyType?: string;
  warrantyPeriod?: string;
  expiryDate?: string;
  rating?: number;
  reviewCount?: number;
  tags?: string[];
  details?: string[];
  fabricCare?: string[];
  isNew?: boolean;
  isTrending?: boolean;
  isBestSeller?: boolean;
  isFeatured?: boolean;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string[];
  focusKeyword?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  imageAltText?: string;
  noIndex?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const productApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    addProduct: builder.mutation({
      query: (productData: FormData | Record<string, unknown>) => ({
        url: "/product/create",
        method: "POST",
        data: productData,
      }),
      invalidatesTags: ["PRODUCT", "BRAND"],
    }),
    updateProduct: builder.mutation({
      query: ({
        productId,
        productInfo,
      }: {
        productId: string;
        productInfo: FormData | Record<string, unknown>;
      }) => ({
        url: `/product/${productId}`,
        method: "PATCH",
        data: productInfo,
      }),
      invalidatesTags: ["PRODUCT", "BRAND"],
    }),
    updateProductByAdmin: builder.mutation({
      query: ({ productId, productInfo }) => ({
        url: `/product/status/${productId}`,
        method: "PATCH",
        data: productInfo,
      }),
      invalidatesTags: ["PRODUCT"],
    }),
    blockProductByAdmin: builder.mutation({
      query: ({ productId, productInfo }) => ({
        url: `/product/block/${productId}`,
        method: "PATCH",
        data: productInfo,
      }),
      invalidatesTags: ["PRODUCT"],
    }),
    removeProduct: builder.mutation({
      query: (productId: string) => ({
        url: `/product/${productId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["PRODUCT", "BRAND"],
    }),
    cancelProduct: builder.mutation({
      query: (productId: string) => ({
        url: `/product/cancel/${productId}`,
        method: "PATCH",
      }),
      invalidatesTags: ["PRODUCT"],
    }),
    getProductDetails: builder.query({
      query: (slugOrId: string) => ({
        url: `/product/${slugOrId}`,
        method: "GET",
      }),
      providesTags: ["PRODUCT"],
      transformResponse: (response: { data?: IProductApiItem }) => response,
    }),
    getAllProducts: builder.query({
      query: (params?: Record<string, string>) => ({
        url: "/product",
        method: "GET",
        params,
      }),
      providesTags: ["PRODUCT"],
      transformResponse: (response: { data?: IProductApiItem[]; meta?: unknown }) => response,
    }),
    getDashboardAnalytics: builder.query({
      query: (params) => ({
        url: "/stats/analytics",
        method: "GET",
        params,
      }),
      transformResponse: (response) => response,
    }),
  }),
});

export const {
  useAddProductMutation,
  useUpdateProductMutation,
  useUpdateProductByAdminMutation,
  useBlockProductByAdminMutation,
  useCancelProductMutation,
  useRemoveProductMutation,
  useGetProductDetailsQuery,
  useGetAllProductsQuery,
  useGetDashboardAnalyticsQuery,
} = productApi;
