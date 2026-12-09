"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SnackbarVariant = "error" | "success" | "info";

/** A link beside the message, such as "View account". Following it dismisses the snackbar. */
export type SnackbarAction = { label: string; href: string };

type SnackbarOptions = { action?: SnackbarAction };

type SnackbarMessage = {
  id: number;
  message: string;
  variant: SnackbarVariant;
  action?: SnackbarAction;
};

type SnackbarContextValue = {
  showError: (message: string, options?: SnackbarOptions) => void;
  showSuccess: (message: string, options?: SnackbarOptions) => void;
  showInfo: (message: string, options?: SnackbarOptions) => void;
};

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

let nextId = 0;
const AUTO_DISMISS_MS = 5000;

export function useSnackbar() {
  const ctx = useContext(SnackbarContext);
  if (!ctx) throw new Error("useSnackbar must be used within SnackbarProvider");
  return ctx;
}

export function SnackbarProvider({ children }: { children: React.ReactNode }) {
  const [messages, setMessages] = useState<SnackbarMessage[]>([]);

  const add = useCallback((message: string, variant: SnackbarVariant, options?: SnackbarOptions) => {
    const id = ++nextId;
    setMessages((prev) => [...prev, { id, message, variant, action: options?.action }]);
    setTimeout(() => {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }, AUTO_DISMISS_MS);
  }, []);

  const remove = useCallback((id: number) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const showError = useCallback((message: string, options?: SnackbarOptions) => add(message, "error", options), [add]);
  const showSuccess = useCallback((message: string, options?: SnackbarOptions) => add(message, "success", options), [add]);
  const showInfo = useCallback((message: string, options?: SnackbarOptions) => add(message, "info", options), [add]);

  return (
    <SnackbarContext.Provider value={{ showError, showSuccess, showInfo }}>
      {children}
      {/* Phones show it at the top, clear of the bottom navbar (hidden from md up) and the notch;
          larger screens keep it at the bottom right. */}
      <div
        className="fixed top-0 left-0 right-0 z-[100] flex flex-col gap-2 p-4 pt-[max(1rem,env(safe-area-inset-top))] pointer-events-none md:top-auto md:left-auto md:right-4 md:bottom-4 md:max-w-sm md:pt-4"
        aria-live="polite"
      >
        {messages.map((item) => (
          // The outer layer is opaque so the page never shows through; the variant tint sits on top of it.
          <div key={item.id} className="pointer-events-auto surface overflow-hidden bg-popover shadow-lg">
            <div
              className={cn(
                "flex items-center justify-between gap-3 surface border px-4 py-3",
                item.variant === "error" &&
                  "border-destructive/50 bg-destructive/10 text-destructive",
                item.variant === "success" &&
                  "border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                item.variant === "info" &&
                  "border-primary/50 bg-primary/10 text-primary"
              )}
            >
              <p className="text-sm font-medium flex-1">{item.message}</p>
              {item.action && (
                <Link
                  href={item.action.href}
                  onClick={() => remove(item.id)}
                  className="tap-target shrink-0 rounded-lg px-2 py-1 text-sm font-semibold underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  {item.action.label}
                </Link>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 opacity-70 hover:opacity-100"
                onClick={() => remove(item.id)}
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </SnackbarContext.Provider>
  );
}
