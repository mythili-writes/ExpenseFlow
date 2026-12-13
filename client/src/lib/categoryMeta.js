import {
  Briefcase,
  Car,
  GraduationCap,
  Gift,
  HeartPulse,
  Home,
  MoreHorizontal,
  Plane,
  Receipt,
  ShoppingBag,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
  Clapperboard,
  Laptop,
} from "lucide-react";

// One solid color + one icon per category, shared by badges, the dashboard
// breakdown and the analytics donut so a category always reads the same.
const FALLBACK = { icon: MoreHorizontal, color: "#7A8798" };

const META = {
  Food: { icon: UtensilsCrossed, color: "#E9A23B" },
  Transport: { icon: Car, color: "#172B4D" },
  Shopping: { icon: ShoppingBag, color: "#E05260" },
  Bills: { icon: Receipt, color: "#0F9D8A" },
  Health: { icon: HeartPulse, color: "#16A36A" },
  Education: { icon: GraduationCap, color: "#3D6FB8" },
  Entertainment: { icon: Clapperboard, color: "#8E5BB5" },
  Travel: { icon: Plane, color: "#2A9DB8" },
  Rent: { icon: Home, color: "#52657D" },
  Salary: { icon: Briefcase, color: "#16A36A" },
  Freelance: { icon: Laptop, color: "#0F9D8A" },
  Business: { icon: TrendingUp, color: "#172B4D" },
  Investment: { icon: TrendingUp, color: "#16A36A" },
  Gift: { icon: Gift, color: "#E9A23B" },
  Other: { icon: Wallet, color: "#7A8798" },
};

export function categoryMeta(category) {
  return META[category] || FALLBACK;
}

export function categoryColor(category) {
  return categoryMeta(category).color;
}

export function categoryIcon(category) {
  return categoryMeta(category).icon;
}
