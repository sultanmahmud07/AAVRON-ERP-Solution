import { baseApi } from "@/redux/baseApi";

export type TBranchStatus = "Pending" | "Active" | "Inactive" | "Rejected";
export type TBranchApprovalStatus = "Pending" | "Approved" | "Rejected";

export interface IBranchApiItem {
  _id: string;
  vendor?:
    | string
    | {
        _id: string;
        name: string;
        slug: string;
        shortName?: string;
        businessType?: string;
        status?: string;
      };
  branchName: string;
  branchCode: string;
  slug: string;
  shortName?: string;
  type?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  manager?: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    role: string;
  };
  managerName?: string;
  isMainBranch?: boolean;
  status: TBranchStatus;
  approvalStatus?: TBranchApprovalStatus;
  requestedBy?: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  approvedBy?: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  approvedAt?: string;
  rejectionReason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICreateBranchPayload {
  vendor?: string;
  branchName: string;
  branchCode: string;
  shortName?: string;
  type?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  managerName?: string;
  isMainBranch?: boolean;
  status?: TBranchStatus;
}

export const branchApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllBranches: builder.query({
      query: (params?: Record<string, string>) => ({
        url: "/branch",
        method: "GET",
        params,
      }),
      providesTags: ["BRANCH"],
    }),
    getBranchDetails: builder.query({
      query: (branchId: string) => ({
        url: `/branch/${branchId}`,
        method: "GET",
      }),
      providesTags: ["BRANCH"],
    }),
    createBranch: builder.mutation({
      query: (branchData: ICreateBranchPayload) => ({
        url: "/branch/create",
        method: "POST",
        data: branchData,
      }),
      invalidatesTags: ["BRANCH", "VENDOR"],
    }),
    updateBranch: builder.mutation({
      query: ({
        branchId,
        branchInfo,
      }: {
        branchId: string;
        branchInfo: Partial<ICreateBranchPayload>;
      }) => ({
        url: `/branch/${branchId}`,
        method: "PATCH",
        data: branchInfo,
      }),
      invalidatesTags: ["BRANCH"],
    }),
    approveBranch: builder.mutation({
      query: ({
        branchId,
        status,
        rejectionReason,
      }: {
        branchId: string;
        status: "Active" | "Rejected";
        rejectionReason?: string;
      }) => ({
        url: `/branch/${branchId}/approval`,
        method: "PATCH",
        data: { status, ...(rejectionReason ? { rejectionReason } : {}) },
      }),
      invalidatesTags: ["BRANCH", "VENDOR"],
    }),
    deleteBranch: builder.mutation({
      query: (branchId: string) => ({
        url: `/branch/${branchId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["BRANCH"],
    }),
  }),
});

export const {
  useGetAllBranchesQuery,
  useGetBranchDetailsQuery,
  useCreateBranchMutation,
  useUpdateBranchMutation,
  useApproveBranchMutation,
  useDeleteBranchMutation,
} = branchApi;
