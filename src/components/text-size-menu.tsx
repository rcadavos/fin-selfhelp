"use client";

import { useId } from "react";
import { ALargeSmall } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useTextSize } from "@/hooks/use-text-size";
import { DEFAULT_TEXT_SIZE, TEXT_SIZE_OPTIONS } from "@/lib/constants/text-size";
import { TOP_BAR_ICON_BUTTON, type TopBarIconButtonSize } from "@/lib/constants/top-bar";
import { cn } from "@/lib/utils";

/**
 * The Aa button: picks the text size for the whole app on this device. It stays
 * open after a pick, so you can step through the sizes and watch the page change.
 */
export function TextSizeMenu({ size = "default" }: { size?: TopBarIconButtonSize }) {
  const [textSize, setTextSize] = useTextSize();
  const sizing = TOP_BAR_ICON_BUTTON[size];
  const headingId = useId();
  const current =
    TEXT_SIZE_OPTIONS.find((o) => o.id === textSize) ??
    TEXT_SIZE_OPTIONS.find((o) => o.id === DEFAULT_TEXT_SIZE)!;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={sizing.button}
          aria-label={`Text size: ${current.label}`}
          title="Text size"
        >
          <ALargeSmall className={sizing.icon} aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-3">
        <div className="flex items-baseline justify-between gap-2">
          <p id={headingId} className="text-sm font-medium">
            Text size
          </p>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {current.label}
          </p>
        </div>
        <div
          role="group"
          aria-labelledby={headingId}
          className="mt-2.5 grid grid-cols-4 gap-1 rounded-lg border bg-muted/40 p-1"
        >
          {TEXT_SIZE_OPTIONS.map((option) => {
            const selected = option.id === textSize;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                aria-label={option.label}
                title={option.label}
                onClick={() => setTextSize(option.id)}
                className={cn(
                  "flex h-10 items-center justify-center rounded-md font-semibold leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  option.glyphClass,
                  // A filled primary chip, not bg-background: on the light theme the
                  // track and bg-background are both near-white, so the pick vanished.
                  selected
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-background hover:text-foreground"
                )}
              >
                A
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 text-xs text-muted-foreground">
          Changes the text on every page, on this device.
        </p>
      </PopoverContent>
    </Popover>
  );
}

/**
 * The same four sizes, as items inside a dropdown menu (the account menu on phones,
 * where the header has no room for the Aa button). Picking one keeps the menu open,
 * like the Aa menu, so you can watch the page change.
 */
export function TextSizeMenuSection() {
  const [textSize, setTextSize] = useTextSize();
  const headingId = useId();
  const current =
    TEXT_SIZE_OPTIONS.find((o) => o.id === textSize) ??
    TEXT_SIZE_OPTIONS.find((o) => o.id === DEFAULT_TEXT_SIZE)!;

  return (
    <div className="px-2.5 pb-1.5 pt-1">
      <div className="flex items-center justify-between gap-2">
        <p id={headingId} className="flex items-center gap-2.5 text-sm">
          <ALargeSmall className="h-4 w-4 shrink-0" aria-hidden />
          Text size
        </p>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {current.label}
        </p>
      </div>
      <div
        role="group"
        aria-labelledby={headingId}
        className="mt-2 grid grid-cols-4 gap-1 rounded-lg border bg-muted/40 p-1"
      >
        {TEXT_SIZE_OPTIONS.map((option) => {
          const selected = option.id === textSize;
          return (
            <DropdownMenuItem
              key={option.id}
              role="menuitemradio"
              aria-checked={selected}
              aria-label={option.label}
              title={option.label}
              onSelect={(e) => {
                e.preventDefault();
                setTextSize(option.id);
              }}
              className={cn(
                "h-10 justify-center rounded-md px-0 font-semibold leading-none max-sm:px-0",
                // The item's own highlight would cover the filled chip, so keep it filled.
                selected
                  ? [
                      "bg-primary text-primary-foreground shadow-sm",
                      "hover:bg-primary focus:bg-primary focus-visible:bg-primary data-[highlighted]:bg-primary",
                      "hover:text-primary-foreground focus:text-primary-foreground focus-visible:text-primary-foreground data-[highlighted]:text-primary-foreground",
                      "dark:hover:bg-primary dark:focus:bg-primary dark:focus-visible:bg-primary dark:data-[highlighted]:bg-primary",
                    ]
                  : "text-muted-foreground"
              )}
            >
              {/* On the span: the item sets its own text size on phones. */}
              <span className={option.glyphClass}>A</span>
            </DropdownMenuItem>
          );
        })}
      </div>
    </div>
  );
}
