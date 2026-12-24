import { baseApi } from "@/redux/baseApi";

export type TVendorStatus = "PENDING" | "ACTIVE" | "SUSPENDED" | "INACTIVE";

export interface IVendorItem {
  _id: string;
  name: string;
  slug: string;
  shortName?: string;
  businessType?: string;
  tagline?: string;
  description?: string;
  logo?: string;
  iconBg?: string;
  email: string;
  phone: string;
  address?: string;
  website?: string;
  owner?: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    role: string;
  };
  status: TVendorStatus;
  commissionRate?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICreateVendorPayload {
  name: string;
  slug?: string;
  shortName?: string;
  businessType?: string;
  tagline?: string;
  description?: string;
  iconBg?: string;
  email: string;
  phone: string;
  address?: string;
  website?: string;
  owner?: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerPassword?: string;
  ownerPhone?: string;
  commissionRate?: number;
  createDefaultBranch?: boolean;
  defaultBranchName?: string;
  defaultBranchCode?: string;
}

export const vendorApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllVendors: builder.query({
      query: (params?: Record<string, string>) => ({
        url: "/vendor",
        method: "GET",
        params,
      }),
      providesTags: ["VENDOR"],
    }),
    getMyVendor: builder.query({
      query: () => ({
        url: "/vendor/my-vendor",
        method: "GET",
      }),
      providesTags: ["VENDOR", "BRANCH"],
    }),
    getVendorDetails: builder.query({
      query: (idOrSlug: string) => ({
        url: `/vendor/${idOrSlug}`,
        method: "GET",
      }),
      providesTags: ["VENDOR"],
    }),
    createVendor: builder.mutation({
      query: (vendorData: ICreateVendorPayload | FormData) => ({
        url: "/vendor/create",
        method: "POST",
        data: vendorData,
      }),
      invalidatesTags: ["VENDOR", "BRANCH", "USER"],
    }),
    updateVendor: builder.mutation({
      query: ({
        vendorId,
        vendorInfo,
      }: {
        vendorId: string;
        vendorInfo: Partial<ICreateVendorPayload> | FormData;
      }) => ({
        url: `/vendor/${vendorId}`,
        method: "PATCH",
        data: vendorInfo,
      }),
      invalidatesTags: ["VENDOR"],
    }),
    updateVendorStatus: builder.mutation({
      query: ({ vendorId, status }: { vendorId: string; status: TVendorStatus }) => ({
        url: `/vendor/${vendorId}/status`,
        method: "PATCH",
        data: { status },
      }),
      invalidatesTags: ["VENDOR"],
    }),
    deleteVendor: builder.mutation({
      query: (vendorId: string) => ({
        url: `/vendor/${vendorId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["VENDOR", "BRANCH"],
    }),
  }),
});

export const {
  useGetAllVendorsQuery,
  useGetMyVendorQuery,
  useGetVendorDetailsQuery,
  useCreateVendorMutation,
  useUpdateVendorMutation,
  useUpdateVendorStatusMutation,
  useDeleteVendorMutation,
} = vendorApi;
