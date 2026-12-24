import { baseApi } from "@/redux/baseApi";

export interface IBrandApiItem {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
  description?: string;
  website?: string;
  productCount?: number;
  status: "Active" | "Inactive";
  vendor?: string | { _id: string; name: string; slug: string; shortName?: string };
  branch?: string | { _id: string; branchName: string; branchCode: string };
  createdAt?: string;
  updatedAt?: string;
}

export const brandApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllBrands: builder.query({
      query: (params?: Record<string, string>) => ({
        url: "/brand",
        method: "GET",
        params,
      }),
      providesTags: ["BRAND"],
    }),
    createBrand: builder.mutation({
      query: (brandData: FormData | Record<string, unknown>) => ({
        url: "/brand/create",
        method: "POST",
        data: brandData,
      }),
      invalidatesTags: ["BRAND"],
    }),
    updateBrand: builder.mutation({
      query: ({
        brandId,
        brandInfo,
      }: {
        brandId: string;
        brandInfo: FormData | Record<string, unknown>;
      }) => ({
        url: `/brand/${brandId}`,
        method: "PATCH",
        data: brandInfo,
      }),
      invalidatesTags: ["BRAND"],
    }),
    removeBrand: builder.mutation({
      query: (brandId: string) => ({
        url: `/brand/${brandId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["BRAND"],
    }),
  }),
});

export const {
  useGetAllBrandsQuery,
  useCreateBrandMutation,
  useUpdateBrandMutation,
  useRemoveBrandMutation,
} = brandApi;
