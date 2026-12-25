import {
  LayoutDashboard,
  AppWindow,
  Package,
  Mail,
  Triangle,
  Compass,
  Boxes,
  Users,
  Home,
  ExternalLink,
  Contact,
  Layers,
  Banknote,
  FileCheck,
  CircleDollarSign,
  BarChart2,
  ClipboardList,
  PlusCircle,
  RotateCcw,
  Receipt,
  ListFilter,
  CreditCard,
  // TrendingUp,
  BarChart3,
  Percent,
  PieChart,
  LineChart,
  Award,
  UserCircle,
  Building,
  Building2,
  UserCog,
  CalendarCheck,
  CalendarDays,
  Calendar,
  UserPlus,
  ShieldCheck,
  ShoppingCart,
  LucideIcon,
  Landmark,
  SlidersHorizontal,
  ArrowRightLeft,
  History,
  UserCheck,
  Truck,
  Box,
  Tags,
  User,
  Store,
  Globe,
  Settings as SettingsGear,
} from "lucide-react";

export interface NavSubItem {
  title: string;
  url: string;
  badge?: string;
}

export interface NavItem {
  title: string;
  url?: string;
  icon: LucideIcon;
  badge?: string;
  roles?: string[];
  module?: string;
  subItems?: NavSubItem[];
}

export interface NavSection {
  sectionTitle: string;
  items: NavItem[];
}

export const erpNavSections: NavSection[] = [
  {
    sectionTitle: "Main",
    items: [
      {
        title: "Dashboard",
        icon: LayoutDashboard,
        url: "/",
        module: "Dashboard Overview",
      },
      {
        title: "Applications",
        icon: AppWindow,
        subItems: [
          { title: "Chat", url: "/apps/chat" },
          { title: "Calendar", url: "/apps/calendar" },
          { title: "Email", url: "/apps/email" },
          { title: "File Manager", url: "/apps/file-manager" },
          { title: "Notes", url: "/apps/notes" },
          { title: "To Do List", url: "/apps/todo" },
        ],
      },
    ],
  },
  {
    sectionTitle: "Inventory",
    items: [
      {
        title: "Products",
        icon: Package,
        url: "/inventory/products",
        module: "Product Management",
        subItems: [
          { title: "Product List", url: "/inventory/products" },
          { title: "Create Product", url: "/inventory/product/add" },
        ],
      },
      { title: "Categories", icon: Mail, url: "/inventory/categories", module: "Category Management" },
      { title: "Brands", icon: Triangle, url: "/inventory/brands", module: "Product Management" },
      { title: "Variants / Units", icon: Compass, url: "/inventory/units", module: "Product Management" },
      { title: "Inventory", icon: Boxes, url: "/inventory/stock-list", module: "Product Management" },
      { title: "Suppliers", icon: Users, url: "/inventory/suppliers", module: "Purchase & Suppliers" },
      { title: "Warehouse", icon: Home, url: "/inventory/warehouse", module: "Product Management" },
      {
        title: "Stock",
        icon: ExternalLink,
        module: "Product Management",
        subItems: [
          { title: "Stock Transfer", url: "/inventory/stock/transfer" },
          { title: "Stock Adjustment", url: "/inventory/stock/adjustment" },
          { title: "Low Stock Alerts", url: "/inventory/stock/low-stock" },
        ],
      },
    ],
  },
  {
    sectionTitle: "Sales",
    items: [
      { title: "New Sale", icon: PlusCircle, url: "/sales/new", module: "Sales & POS Orders" },
      { title: "Sales Orders", icon: Layers, url: "/sales/orders", module: "Sales & POS Orders" },
      { title: "POS System", icon: ShoppingCart, url: "/sales/pos", module: "Sales & POS Orders" },
      { title: "Customers", icon: Contact, url: "/sales/customers", module: "Sales & POS Orders" },
      {
        title: "Sales Quotes",
        icon: FileCheck,
        module: "Sales & POS Orders",
        subItems: [
          { title: "Create Quote", url: "/sales/quotes/create" },
          { title: "Manage Quotes", url: "/sales/quotes/list" },
        ],
      },
      { title: "Refunds", icon: CircleDollarSign, url: "/sales/refunds", module: "Sales & POS Orders" },
      { title: "Sales Analytics", icon: BarChart2, url: "/sales/analytics", module: "Sales & POS Orders" },
    ],
  },
  {
    sectionTitle: "Purchase",
    items: [
      { title: "Add purchase", icon: PlusCircle, url: "/purchase/add", module: "Purchase & Suppliers" },
      { title: "Manage purchase", icon: ClipboardList, url: "/purchase/manage", module: "Purchase & Suppliers" },
      { title: "Purchase return", icon: RotateCcw, url: "/purchase/returns", module: "Purchase & Suppliers" },
    ],
  },
  {
    sectionTitle: "Due Management",
    items: [
      { title: "Customer Due", icon: UserCheck, url: "/due/customer-due", module: "Due Management" },
      { title: "Supplier Due", icon: Truck, url: "/due/supplier-due", module: "Due Management" },
    ],
  },
  {
    sectionTitle: "Finance",
    items: [
      { title: "Expenses", icon: Receipt, url: "/finance/expenses", module: "Finance & Cashflow" },
      { title: "Expense Category", icon: ListFilter, url: "/finance/expense-category", module: "Finance & Cashflow" },
      { title: "Payments", icon: CreditCard, url: "/finance/payments", module: "Finance & Cashflow" },
      // { title: "Cashflow", icon: TrendingUp, url: "/finance/cashflow" },
      { title: "Budgeting", icon: BarChart3, url: "/finance/budgeting", module: "Finance & Cashflow" },
      { title: "Taxes", icon: Percent, url: "/finance/taxes", module: "Finance & Cashflow" },
      {
        title: "Reports",
        icon: PieChart,
        module: "Finance & Cashflow",
        subItems: [
          { title: "Expense Summary", url: "/finance/reports/expense-summary" },
          { title: "Income Summary", url: "/finance/reports/income-summary" },
          { title: "Profit & Loss", url: "/finance/reports/profit-loss" },
          { title: "Income vs Expense", url: "/finance/reports/income-vs-expense" },
          { title: "Tax Summary", url: "/finance/reports/tax-summary" },
        ],
      },
    ],
  },
  {
    sectionTitle: "Accounting",
    items: [
      { title: "Chart of Accounts", icon: Landmark, url: "/accounting/chart-of-accounts", module: "Accounting & Ledger" },
      { title: "Balance Adjustment", icon: SlidersHorizontal, url: "/accounting/balance-adjustment", module: "Accounting & Ledger" },
      { title: "Balance Transfer", icon: ArrowRightLeft, url: "/accounting/balance-transfer", module: "Accounting & Ledger" },
      { title: "Transaction History", icon: History, url: "/accounting/transaction-history", module: "Accounting & Ledger" },
    ],
  },
  {
    sectionTitle: "Asset Management",
    items: [
      { title: "Assets", icon: Box, url: "/assets/list", module: "Asset Management" },
      { title: "Assignments", icon: UserCheck, url: "/assets/assignments", module: "Asset Management" },
      { title: "Asset Types", icon: Tags, url: "/assets/types", module: "Asset Management" },
    ],
  },
  {
    sectionTitle: "HRM",
    items: [
      { title: "Employees", icon: UserCircle, url: "/hrm/employees", module: "HRM & Payroll" },
      { title: "Departments", icon: Building, url: "/hrm/departments", module: "HRM & Payroll" },
      { title: "Designations / Roles", icon: UserCog, url: "/hrm/designations", module: "HRM & Payroll" },
      { title: "Attendance", icon: CalendarCheck, url: "/hrm/attendance", module: "HRM & Payroll" },
      {
        title: "Leave",
        icon: CalendarDays,
        module: "HRM & Payroll",
        subItems: [
          { title: "Leaves", url: "/hrm/leaves" },
          { title: "Leave Types", url: "/hrm/leave-types" },
        ],
      },
      { title: "Holidays", icon: Calendar, url: "/hrm/holidays", module: "HRM & Payroll" },
      { title: "Payroll", icon: Banknote, url: "/hrm/payroll", module: "HRM & Payroll" },
      { title: "Recruitment", icon: UserPlus, url: "/hrm/recruitment", module: "HRM & Payroll" },
      { title: "Performance & Appraisal", icon: Award, url: "/hrm/performance", module: "HRM & Payroll" },
      { title: "Training & Development", icon: ShieldCheck, url: "/hrm/training", module: "HRM & Payroll" },
      { title: "HR Analytics", icon: LineChart, url: "/hrm/analytics", module: "HRM & Payroll" },
    ],
  },
  {
    sectionTitle: "Website & Storefront",
    items: [
      {
        title: "Website CMS",
        icon: Globe,
        url: "/system/website-cms",
        module: "Category Management",
        roles: ["SUPER_ADMIN", "ADMIN", "VENDOR", "BRANCH_MANAGER"],
      },
    ],
  },
  {
    sectionTitle: "System",
    items: [
      {
        title: "Vendors / Companies",
        icon: Store,
        url: "/system/vendors",
        roles: ["SUPER_ADMIN"],
      },
      {
        title: "User Management",
        icon: User,
        url: "/system/users",
        module: "User Administration",
        roles: ["SUPER_ADMIN", "ADMIN", "VENDOR", "BRANCH_MANAGER"],
      },
      {
        title: "Roles & Permissions",
        icon: Layers,
        url: "/system/roles",
        module: "User Administration",
        roles: ["SUPER_ADMIN", "ADMIN", "VENDOR"],
      },
      {
        title: "Delete Requests",
        icon: SettingsGear,
        url: "/system/delete-requests",
        module: "User Administration",
        roles: ["SUPER_ADMIN", "ADMIN", "VENDOR"],
      },
      {
        title: "Branch",
        icon: Building2,
        url: "/system/branch",
        module: "Branch Management",
        roles: ["SUPER_ADMIN", "ADMIN", "VENDOR", "BRANCH_MANAGER"],
      },
      {
        title: "Settings",
        icon: ClipboardList,
        subItems: [
          { title: "General", url: "/system/settings/general" },
          { title: "Security", url: "/system/settings/security" },
          { title: "Notifications", url: "/system/settings/notifications" },
          { title: "Integrations", url: "/system/settings/integrations" },
        ],
      },
    ],
  },
];
