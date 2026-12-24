import { role } from "@/constants/role";
import { adminSidebarItems } from "@/routes/adminSidebarItems";
import { TRole } from "@/types";

export const getSidebarItems = (userRole: TRole) => {
  switch (userRole) {
    case role.superAdmin:
    case role.admin:
    case role.vendor:
    case role.branchManager:
    case role.staff:
      return [...adminSidebarItems];
    // case role.sender:
    //   return [...senderSidebarItems];
    // case role.receiver:
    //   return [...receiverSidebarItems];
    default:
      return [];
  }
};
