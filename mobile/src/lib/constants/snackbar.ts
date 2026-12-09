import type { ThemeToken } from "@/constants/theme";

/** How long a snackbar stays before it leaves on its own (the web's `AUTO_DISMISS_MS`). */
export const SNACKBAR_AUTO_DISMISS_MS = 5000;

export type SnackbarVariant = "error" | "success" | "info";

/**
 * Each kind's tint, border and text, laid over an opaque `bg-popover` so the screen never
 * shows through. `icon` is the palette token for the ×, since lucide takes a raw color.
 */
export const SNACKBAR_VARIANTS: Record<SnackbarVariant, { container: string; label: string; icon: ThemeToken }> = {
  error: { container: "border-destructive/50 bg-destructive/10", label: "text-destructive", icon: "destructive" },
  success: { container: "border-success/50 bg-success/10", label: "text-success", icon: "success" },
  info: { container: "border-primary/50 bg-primary/10", label: "text-primary", icon: "primary" },
};
