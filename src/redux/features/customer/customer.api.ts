import { baseApi } from "@/redux/baseApi";

export type TCustomerSource =
  | "WEBSITE_SIGNUP"
  | "WEBSITE_ORDER"
  | "GUEST_ORDER"
  | "DASHBOARD_MANUAL"
  | "POS";

export interface ICustomerItem {
  _id: string;
  customerCode: string;
  vendor?:
    | string
    | {
        _id: string;
        name: string;
        slug: string;
        shortName?: string;
      };
  branch?:
    | string
    | {
        _id: string;
        branchName: string;
        branchCode: string;
      };
  user?: {
    _id: string;
    name: string;
    email: string;
    isActive?: string;
    isVerified?: boolean;
  };
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  source: TCustomerSource;
  totalOrders: number;
  totalSpent: number;
  lastOrderNumber?: string;
  lastOrderAt?: string;
  status: "Active" | "Inactive";
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICreateCustomerPayload {
  vendor?: string;
  branch?: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  source?: TCustomerSource;
  status?: "Active" | "Inactive";
  notes?: string;
}

export const customerApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllCustomers: builder.query({
      query: (params?: Record<string, string>) => ({
        url: "/customer",
        method: "GET",
        params,
      }),
      providesTags: ["CUSTOMER"],
    }),
    getCustomerDetails: builder.query({
      query: (customerId: string) => ({
        url: `/customer/${customerId}`,
        method: "GET",
      }),
      providesTags: ["CUSTOMER"],
    }),
    getCustomerOrders: builder.query({
      query: (customerId: string) => ({
        url: `/customer/${customerId}/orders`,
        method: "GET",
      }),
    }),
    createCustomer: builder.mutation({
      query: (customerData: ICreateCustomerPayload) => ({
        url: "/customer/create",
        method: "POST",
        data: customerData,
      }),
      invalidatesTags: ["CUSTOMER"],
    }),
    updateCustomer: builder.mutation({
      query: ({
        customerId,
        customerInfo,
      }: {
        customerId: string;
        customerInfo: Partial<ICreateCustomerPayload>;
      }) => ({
        url: `/customer/${customerId}`,
        method: "PATCH",
        data: customerInfo,
      }),
      invalidatesTags: ["CUSTOMER"],
    }),
    deleteCustomer: builder.mutation({
      query: (customerId: string) => ({
        url: `/customer/${customerId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["CUSTOMER"],
    }),
  }),
});

export const {
  useGetAllCustomersQuery,
  useGetCustomerDetailsQuery,
  useGetCustomerOrdersQuery,
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  useDeleteCustomerMutation,
} = customerApi;
