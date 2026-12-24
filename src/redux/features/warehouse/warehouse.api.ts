import { baseApi } from "@/redux/baseApi";

export interface IWarehouseApiItem {
  _id: string;
  warehouseCode: string;
  name: string;
  contactPerson: string;
  contactUser?: string | { _id: string; name: string; email?: string; phone?: string };
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  capacity: number;
  used: number;
  status: "Active" | "Inactive";
  vendor?: string | { _id: string; name: string; slug: string; shortName?: string };
  branch?: string | { _id: string; branchName: string; branchCode: string };
  createdAt?: string;
  updatedAt?: string;
}

export const warehouseApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllWarehouses: builder.query({
      query: (params?: Record<string, string>) => ({
        url: "/warehouse",
        method: "GET",
        params,
      }),
      providesTags: ["WAREHOUSE"],
    }),
    getSingleWarehouse: builder.query({
      query: (warehouseId: string) => ({
        url: `/warehouse/${warehouseId}`,
        method: "GET",
      }),
      providesTags: ["WAREHOUSE"],
    }),
    createWarehouse: builder.mutation({
      query: (warehouseData: Record<string, unknown>) => ({
        url: "/warehouse/create",
        method: "POST",
        data: warehouseData,
      }),
      invalidatesTags: ["WAREHOUSE"],
    }),
    updateWarehouse: builder.mutation({
      query: ({
        warehouseId,
        warehouseInfo,
      }: {
        warehouseId: string;
        warehouseInfo: Record<string, unknown>;
      }) => ({
        url: `/warehouse/${warehouseId}`,
        method: "PATCH",
        data: warehouseInfo,
      }),
      invalidatesTags: ["WAREHOUSE"],
    }),
    removeWarehouse: builder.mutation({
      query: (warehouseId: string) => ({
        url: `/warehouse/${warehouseId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["WAREHOUSE"],
    }),
  }),
});

export const {
  useGetAllWarehousesQuery,
  useGetSingleWarehouseQuery,
  useCreateWarehouseMutation,
  useUpdateWarehouseMutation,
  useRemoveWarehouseMutation,
} = warehouseApi;
