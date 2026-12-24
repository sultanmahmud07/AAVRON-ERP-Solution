import { baseApi } from "@/redux/baseApi";

export type TVariantType = "Attribute" | "Unit" | "Specification" | "FabricCare";

export interface IVariantApiItem {
  _id: string;
  name: string;
  slug: string;
  type: TVariantType;
  shortName?: string;
  options: string[];
  isFavorite?: boolean;
  status: "Active" | "Inactive";
  vendor?: string | { _id: string; name: string; slug: string; shortName?: string };
  branch?: string | { _id: string; branchName: string; branchCode: string };
  createdAt?: string;
  updatedAt?: string;
}

export interface ICreateVariantPayload {
  name: string;
  type?: TVariantType;
  shortName?: string;
  options?: string[];
  isFavorite?: boolean;
  status?: "Active" | "Inactive";
  vendor?: string;
  branch?: string;
}

export const variantApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllVariants: builder.query({
      query: (params?: Record<string, string>) => ({
        url: "/variant",
        method: "GET",
        params,
      }),
      providesTags: ["VARIANT"],
    }),
    createVariant: builder.mutation({
      query: (variantData: ICreateVariantPayload) => ({
        url: "/variant/create",
        method: "POST",
        data: variantData,
      }),
      invalidatesTags: ["VARIANT"],
    }),
    updateVariant: builder.mutation({
      query: ({
        variantId,
        variantInfo,
      }: {
        variantId: string;
        variantInfo: Partial<ICreateVariantPayload>;
      }) => ({
        url: `/variant/${variantId}`,
        method: "PATCH",
        data: variantInfo,
      }),
      invalidatesTags: ["VARIANT"],
    }),
    removeVariant: builder.mutation({
      query: (variantId: string) => ({
        url: `/variant/${variantId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["VARIANT"],
    }),
  }),
});

export const {
  useGetAllVariantsQuery,
  useCreateVariantMutation,
  useUpdateVariantMutation,
  useRemoveVariantMutation,
} = variantApi;
