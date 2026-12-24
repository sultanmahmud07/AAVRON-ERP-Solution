import { ComponentType } from "react";

export type { ISendOtp, IVerifyOtp, ILogin } from "./auth.type";

export interface IResponse<T> {
  statusCode: number;
  success: boolean;
  message: string;
  data: T;
}
export interface IMeta {
    limit: number;
    page: number;
    total: number;
    totalPage: number;
  }
export interface IResponseWithMeta<T> {
  statusCode: number;
  success: boolean;
  message: string;
  meta: IMeta
  data: T;
}
export interface IApiError {
  status: number;
  data: {
    success: boolean;
    message: string;
    error?: unknown;
    errorSources: { message: string; path: string }[];
  };
}
export interface ISidebarItem {
  title: string;
  items: {
    title: string;
    url: string;
    component: ComponentType;
    icon: ComponentType;
  }[];
}

export type TRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "VENDOR"
  | "BRANCH_MANAGER"
  | "STAFF"
  | "SENDER"
  | "RECEIVER"
  | "USER";

type ZodIssue = {
  code: string;
  expected: string;
  received: string;
  path: string[];
  message: string;
};

type ErrorSource = {
  path: string;
  message: string;
};

export interface IErrorResponse {
  success: boolean;
  message: string;
  errorSources?: ErrorSource[];
  err?: {
    issues: ZodIssue[];
    name: string;
  };
  stack?: string;
}

export interface IModulePermission {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  export: boolean;
}

export interface ICustomRoleRef {
  _id: string;
  name: string;
  slug: string;
  baseRole: TRole;
  status?: "Active" | "Inactive";
  permissions?: Record<string, IModulePermission>;
}

export interface IAuth {
  provider: "credentials" | "google" | string;
  providerId: string;
}

export interface IUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  picture?: string;
  password: string;
  isDeleted: boolean;
  isActive: "ACTIVE" | "INACTIVE" | "BLOCKED";
  isVerified: boolean;
  role: TRole;
  vendor?: string | { _id: string; name: string; slug: string; shortName?: string };
  branch?: string | { _id: string; branchName: string; branchCode: string; status?: string };
  branches?: Array<string | { _id: string; branchName: string; branchCode: string; status?: string }>;
  customRole?: string | ICustomRoleRef;
  department?: string;
  permissions?: Record<string, IModulePermission>;
  auths: IAuth[];
  createdAt: string; 
  updatedAt: string;
}
export interface IContact {
  _id: string;
  name: string; 
  email: string;
  phone: string;
  message: string;
  createdAt: string;
  updatedAt: string;
}