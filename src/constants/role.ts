export const role = {
  superAdmin: "SUPER_ADMIN",
  admin: "ADMIN",
  vendor: "VENDOR",
  branchManager: "BRANCH_MANAGER",
  staff: "STAFF",
  sender: "SENDER",
  receiver: "RECEIVER"
} as const;

export type Role = (typeof role)[keyof typeof role];