import {
  FiGrid,
  FiLayers,
  FiUsers,
  FiList,
  FiBarChart2,
  FiPlusCircle,
  FiTrendingUp,
  FiTrendingDown,
  FiRepeat,
  FiClock,
  FiUser,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import type { UserRole } from "@/models/User";

export interface NavItem {
  label: string;
  href: string;
  icon: IconType;
}

export const NAV_CONFIG: Record<UserRole, NavItem[]> = {
  owner: [
    { label: "Dashboard", href: "/owner/dashboard", icon: FiGrid },
    { label: "Services", href: "/owner/services", icon: FiLayers },
    { label: "Users", href: "/owner/users", icon: FiUsers },
    { label: "Entry Collection", href: "/owner/entries", icon: FiList },
    { label: "Transactions", href: "/owner/transactions", icon: FiRepeat },
    { label: "Expenses", href: "/owner/expenses", icon: FiTrendingDown },
    { label: "Daily History", href: "/owner/daily-history", icon: FiClock },
    { label: "Reports", href: "/owner/reports", icon: FiBarChart2 },
    { label: "Profile", href: "/owner/profile", icon: FiUser },
  ],
  partner: [
    { label: "Dashboard", href: "/partner/dashboard", icon: FiGrid },
    { label: "New Entry", href: "/partner/new-entry", icon: FiPlusCircle },
    { label: "My Entries", href: "/partner/entries", icon: FiList },
    { label: "My Transactions", href: "/partner/transactions", icon: FiRepeat },
    { label: "My Expenses", href: "/partner/expenses", icon: FiTrendingDown },
    { label: "My Performance", href: "/partner/performance", icon: FiTrendingUp },
  ],
  worker: [
    { label: "Dashboard", href: "/worker/dashboard", icon: FiGrid },
    { label: "New Entry", href: "/worker/new-entry", icon: FiPlusCircle },
    { label: "My Entries", href: "/worker/entries", icon: FiList },
    { label: "My Transactions", href: "/worker/transactions", icon: FiRepeat },
    { label: "My Expenses", href: "/worker/expenses", icon: FiTrendingDown },
    { label: "My Performance", href: "/worker/performance", icon: FiTrendingUp },
  ],
};

export const ROLE_LABEL: Record<UserRole, string> = {
  owner: "Owner",
  partner: "Partner",
  worker: "Worker",
};
