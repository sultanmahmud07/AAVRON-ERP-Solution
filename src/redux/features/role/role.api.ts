import { baseApi } from "@/redux/baseApi";
import { IModulePermission, TRole } from "@/types";

export const ERP_PERMISSION_MODULES = [
  "Dashboard Overview",
  "Product Management",
  "Category Management",
  "Sales & POS Orders",
  "Purchase & Suppliers",
  "Due Management",
  "Finance & Cashflow",
  "Accounting & Ledger",
  "Asset Management",
  "Branch Management",
  "HRM & Payroll",
  "User Administration",
] as const;

export interface IVendorRoleItem {
  _id: string;
  name: string;
  slug: string;
  baseRole: TRole;
  vendor?: string | { _id: string; name: string; slug: string; shortName?: string };
  description?: string;
  status: "Active" | "Inactive";
  isSystem?: boolean;
  permissions: Record<string, IModulePermission>;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICreateRolePayload {
  name: string;
  slug?: string;
  baseRole: "ADMIN" | "BRANCH_MANAGER" | "STAFF";
  vendor?: string;
  description?: string;
  status?: "Active" | "Inactive";
  permissions?: Record<string, IModulePermission>;
}

export const roleApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllRoles: builder.query({
      query: (params?: Record<string, string>) => ({
        url: "/role",
        method: "GET",
        params,
      }),
      providesTags: ["ROLE"],
    }),
    getRoleDetails: builder.query({
      query: (roleId: string) => ({
        url: `/role/${roleId}`,
        method: "GET",
      }),
      providesTags: ["ROLE"],
    }),
    createRole: builder.mutation({
      query: (roleData: ICreateRolePayload) => ({
        url: "/role/create",
        method: "POST",
        data: roleData,
      }),
      invalidatesTags: ["ROLE"],
    }),
    updateRole: builder.mutation({
      query: ({
        roleId,
        roleInfo,
      }: {
        roleId: string;
        roleInfo: Partial<ICreateRolePayload>;
      }) => ({
        url: `/role/${roleId}`,
        method: "PATCH",
        data: roleInfo,
      }),
      invalidatesTags: ["ROLE", "USER"],
    }),
    deleteRole: builder.mutation({
      query: (roleId: string) => ({
        url: `/role/${roleId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["ROLE"],
    }),
  }),
});

export const {
  useGetAllRolesQuery,
  useGetRoleDetailsQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
} = roleApi;
