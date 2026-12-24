import { baseApi } from "@/redux/baseApi";

export interface ISupplierApiItem {
  _id: string;
  supplierCode: string;
  name: string;
  companyName?: string;
  email?: string;
  phone?: string;
  country?: string;
  city?: string;
  address?: string;
  logo?: string;
  notes?: string;
  status: "Active" | "Inactive";
  vendor?: string | { _id: string; name: string; slug: string; shortName?: string };
  branch?: string | { _id: string; branchName: string; branchCode: string };
  createdAt?: string;
  updatedAt?: string;
}

export const supplierApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllSuppliers: builder.query({
      query: (params?: Record<string, string>) => ({
        url: "/supplier",
        method: "GET",
        params,
      }),
      providesTags: ["SUPPLIER"],
    }),
    createSupplier: builder.mutation({
      query: (supplierData: FormData | Record<string, unknown>) => ({
        url: "/supplier/create",
        method: "POST",
        data: supplierData,
      }),
      invalidatesTags: ["SUPPLIER"],
    }),
    updateSupplier: builder.mutation({
      query: ({
        supplierId,
        supplierInfo,
      }: {
        supplierId: string;
        supplierInfo: FormData | Record<string, unknown>;
      }) => ({
        url: `/supplier/${supplierId}`,
        method: "PATCH",
        data: supplierInfo,
      }),
      invalidatesTags: ["SUPPLIER"],
    }),
    removeSupplier: builder.mutation({
      query: (supplierId: string) => ({
        url: `/supplier/${supplierId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["SUPPLIER"],
    }),
  }),
});

export const {
  useGetAllSuppliersQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useRemoveSupplierMutation,
} = supplierApi;
