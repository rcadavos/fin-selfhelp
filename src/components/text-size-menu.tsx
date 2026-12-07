"use client";

import { useId } from "react";
import { ALargeSmall } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useTextSize } from "@/hooks/use-text-size";
import { DEFAULT_TEXT_SIZE, TEXT_SIZE_OPTIONS, type TextSizeId } from "@/lib/constants/text-size";
import { TOP_BAR_ICON_BUTTON, type TopBarIconButtonSize } from "@/lib/constants/top-bar";
import { cn } from "@/lib/utils";

function textSizeOption(id: TextSizeId) {
  return (
    TEXT_SIZE_OPTIONS.find((o) => o.id === id) ??
    TEXT_SIZE_OPTIONS.find((o) => o.id === DEFAULT_TEXT_SIZE)!
  );
}

/** The four sizes as a row of "A" buttons, labelled by the caller's heading. */
function TextSizePicker({
  labelledBy,
  value,
  onChange,
  className,
}: {
  labelledBy: string;
  value: TextSizeId;
  onChange: (id: TextSizeId) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      className={cn("grid grid-cols-4 gap-1 rounded-lg border bg-muted/40 p-1", className)}
    >
      {TEXT_SIZE_OPTIONS.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected}
            aria-label={option.label}
            title={option.label}
            onClick={() => onChange(option.id)}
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
  );
}

/**
 * The Aa button: picks the text size for the whole app on this device. It stays
 * open after a pick, so you can step through the sizes and watch the page change.
 */
export function TextSizeMenu({ size = "default" }: { size?: TopBarIconButtonSize }) {
  const [textSize, setTextSize] = useTextSize();
  const sizing = TOP_BAR_ICON_BUTTON[size];
  const headingId = useId();
  const current = textSizeOption(textSize);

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
        <TextSizePicker labelledBy={headingId} value={textSize} onChange={setTextSize} className="mt-2.5" />
        <p className="mt-2.5 text-xs text-muted-foreground">
          Changes the text on every page, on this device.
        </p>
      </PopoverContent>
    </Popover>
  );
}

/**
 * The same four sizes laid out in the open, for the phone More panel, where the
 * header has no room for the Aa button.
 */
export function TextSizeControl({ className }: { className?: string }) {
  const [textSize, setTextSize] = useTextSize();
  const headingId = useId();
  const current = textSizeOption(textSize);

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2">
        <p id={headingId} className="flex items-center gap-2 text-sm font-medium text-foreground">
          <ALargeSmall className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          Text size
        </p>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {current.label}
        </p>
      </div>
      <TextSizePicker labelledBy={headingId} value={textSize} onChange={setTextSize} className="mt-2" />
    </div>
  );
}
