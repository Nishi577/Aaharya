import {
  Building2,
  ClipboardCheck,
  CreditCard,
  FileBarChart2,
  History,
  IndianRupee,
  LayoutDashboard,
  ListChecks,
  PackageCheck,
  QrCode,
  ReceiptText,
  ScanLine,
  ShieldCheck,
  Users,
  UtensilsCrossed,
} from "lucide-react";

import type { NavItem } from "@/components/warmshift";

export const workerNav: NavItem[] = [
  { to: "/worker/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/worker/meals", label: "Find Meals", icon: UtensilsCrossed },
  { to: "/worker/pass", label: "Worker Pass", icon: QrCode },
  { to: "/worker/history", label: "Meal History", icon: History },
];

export const sponsorNav: NavItem[] = [
  { to: "/sponsor/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/sponsor/workers", label: "Workforce & Shifts", icon: Users },
  { to: "/sponsor/programmes", label: "Programmes", icon: ListChecks },
  { to: "/sponsor/reports", label: "Reports & Ledger", icon: FileBarChart2 },
];

export const kitchenNav: NavItem[] = [
  { to: "/kitchen/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/kitchen/listings", label: "Listings & MealLoop", icon: UtensilsCrossed },
  { to: "/kitchen/redemptions", label: "QR Redemptions", icon: ScanLine },
  { to: "/kitchen/earnings", label: "Earnings & Settlements", icon: IndianRupee },
];

export const communityNav: NavItem[] = [
  { to: "/community/dashboard", label: "Overview & Confirmations", icon: LayoutDashboard },
  { to: "/community/collections", label: "MealLoop Collections", icon: PackageCheck },
];

export const adminNav: NavItem[] = [
  { to: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/verifications", label: "ShiftProof Queue", icon: ShieldCheck },
  { to: "/admin/organisations", label: "Organisations", icon: Building2 },
  { to: "/admin/partners", label: "Kitchens & Partners", icon: ClipboardCheck },
  { to: "/admin/transactions", label: "Transactions & MealLoop", icon: ReceiptText },
  { to: "/admin/reports", label: "Reports & Audit Log", icon: CreditCard },
];
