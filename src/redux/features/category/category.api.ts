import { baseApi } from "@/redux/baseApi";

export interface ICategoryApiItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  thumbnail?: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string[];
  itemCount?: number;
  subcategoriesCount?: number;
  tagline?: string;
  badge?: string;
  startingPrice?: number;
  status: "Active" | "Inactive";
  vendor?: string | { _id: string; name: string; slug: string; shortName?: string };
  branch?: string | { _id: string; branchName: string; branchCode: string };
  createdAt?: string;
  updatedAt?: string;
}

export interface ISubcategoryApiItem {
  _id: string;
  name: string;
  slug: string;
  category: string | { _id: string; name: string; slug: string; image?: string; status?: string };
  description?: string;
  image?: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string[];
  status: "Active" | "Inactive";
  vendor?: string | { _id: string; name: string; slug: string; shortName?: string };
  branch?: string | { _id: string; branchName: string; branchCode: string };
  createdAt?: string;
  updatedAt?: string;
}

export const categoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    addCategory: builder.mutation({
      query: (categoryData: FormData | Record<string, unknown>) => ({
        url: "/category/create",
        method: "POST",
        data: categoryData,
      }),
      invalidatesTags: ["CATEGORY"],
    }),
    updateCategory: builder.mutation({
      query: ({
        categoryId,
        categoryInfo,
      }: {
        categoryId: string;
        categoryInfo: FormData | Record<string, unknown>;
      }) => ({
        url: `/category/${categoryId}`,
        method: "PATCH",
        data: categoryInfo,
      }),
      invalidatesTags: ["CATEGORY", "SUBCATEGORY"],
    }),
    removeCategory: builder.mutation({
      query: (categoryId: string) => ({
        url: `/category/${categoryId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["CATEGORY", "SUBCATEGORY"],
    }),
    getCategoryDetails: builder.query({
      query: (params: string) => ({
        url: `/category/${params}`,
        method: "GET",
      }),
      transformResponse: (response: { data?: ICategoryApiItem }) => response.data,
    }),
    getAllCategories: builder.query({
      query: (params?: Record<string, string>) => ({
        url: "/category",
        method: "GET",
        params,
      }),
      providesTags: ["CATEGORY"],
      transformResponse: (response: unknown) => response,
    }),

    // Subcategories
    getAllSubcategories: builder.query({
      query: (params?: Record<string, string>) => ({
        url: "/subcategory",
        method: "GET",
        params,
      }),
      providesTags: ["SUBCATEGORY"],
    }),
    createSubcategory: builder.mutation({
      query: (subcategoryData: FormData | Record<string, unknown>) => ({
        url: "/subcategory/create",
        method: "POST",
        data: subcategoryData,
      }),
      invalidatesTags: ["SUBCATEGORY", "CATEGORY"],
    }),
    updateSubcategory: builder.mutation({
      query: ({
        subcategoryId,
        subcategoryInfo,
      }: {
        subcategoryId: string;
        subcategoryInfo: FormData | Record<string, unknown>;
      }) => ({
        url: `/subcategory/${subcategoryId}`,
        method: "PATCH",
        data: subcategoryInfo,
      }),
      invalidatesTags: ["SUBCATEGORY", "CATEGORY"],
    }),
    removeSubcategory: builder.mutation({
      query: (subcategoryId: string) => ({
        url: `/subcategory/${subcategoryId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["SUBCATEGORY", "CATEGORY"],
    }),
  }),
});

export const {
  useAddCategoryMutation,
  useUpdateCategoryMutation,
  useRemoveCategoryMutation,
  useGetCategoryDetailsQuery,
  useGetAllCategoriesQuery,
  useGetAllSubcategoriesQuery,
  useCreateSubcategoryMutation,
  useUpdateSubcategoryMutation,
  useRemoveSubcategoryMutation,
} = categoryApi;
