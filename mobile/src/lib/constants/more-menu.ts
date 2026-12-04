import {
  Banknote,
  Bell,
  Calculator,
  Car,
  Gift,
  HandCoins,
  MessageSquarePlus,
  Target,
  type LucideIcon,
} from "lucide-react-native";

import type { AppFeatureKey } from "@shared/app-mode";

import { WEB_ROUTES } from "@/lib/constants/app";

export type MoreMenuWebPage = {
  label: string;
  path: string;
  icon: LucideIcon;
  /** Left out for pages every app mode keeps. */
  feature?: AppFeatureKey;
};

/**
 * The web sidebar's pages that have no screen in the app yet, in the sidebar's order.
 * The More menu opens them in the browser, and hides any whose feature the mode turns off.
 */
export const MORE_MENU_WEB_PAGES: readonly MoreMenuWebPage[] = [
  { label: "Expenses", path: WEB_ROUTES.expenses, icon: Banknote, feature: "expenses" },
  { label: "Receivables", path: WEB_ROUTES.receivables, icon: HandCoins, feature: "receivables" },
  { label: "Vehicles", path: WEB_ROUTES.vehicles, icon: Car, feature: "vehicles" },
  { label: "Goals", path: WEB_ROUTES.goals, icon: Target, feature: "goals" },
  { label: "Reminders", path: WEB_ROUTES.reminders, icon: Bell, feature: "reminders" },
  { label: "Calculators", path: WEB_ROUTES.calculators, icon: Calculator },
  { label: "Refer & Earn", path: WEB_ROUTES.referrals, icon: Gift },
  { label: "Review & Feedback", path: WEB_ROUTES.feedback, icon: MessageSquarePlus },
];
