"use client";

import * as React from "react";
import { CalendarDays, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useUserPreferencesOptional } from "@/contexts/user-preferences-context";
import { DATE_INPUT_HINT } from "@/lib/constants/calendar";
import { formatYmdLocal } from "@/lib/expense-due-date";
import { DEFAULT_USER_PREFERENCES } from "@/lib/user-preferences";
import { dateInputOrderFor, parseDateInput } from "@/lib/utils/parse-date-input";

/** Parse `YYYY-MM-DD` as a local calendar date (no UTC shift). */
export function parseYmdToLocalDate(ymd: string): Date | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!m) return undefined;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const dt = new Date(y, mo, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo || dt.getDate() !== d) return undefined;
  return dt;
}

export type DatePickerProps = {
  id?: string;
  /** Empty string or `YYYY-MM-DD`. */
  value: string;
  onChange: (ymd: string) => void;
  disabled?: boolean;
  /** Native tooltip on the field. */
  title?: string;
  placeholder?: string;
  /** Render selected value in the field; receives `YYYY-MM-DD`. */
  formatDisplay?: (ymd: string) => string;
  className?: string;
  /** Extra classes for the field. */
  triggerClassName?: string;
  /** Popover content z-index (e.g. inside dialogs). */
  contentZIndexClass?: string;
  /** Hide dates that bleed in from adjacent months (default true). */
  showOutsideDays?: boolean;
  /** Lock the calendar to a single month — hides prev/next navigation. */
  disableNavigation?: boolean;
  /** For an optional date: shows a clear button, and erasing the text empties the value. */
  clearable?: boolean;
};

const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

/**
 * A date field you can type into ("Sep 25, 2027", "09/25/2027", "tomorrow") or
 * pick from the calendar. With a mouse, clicking the text opens the calendar beside
 * it; on a touch screen, tapping the text brings up the keyboard and the calendar
 * button opens the calendar, so the two never fight for the screen.
 */
export function DatePicker({
  id,
  value,
  onChange,
  disabled,
  title,
  placeholder = "Pick a date",
  formatDisplay,
  className,
  triggerClassName,
  contentZIndexClass = "z-[100]",
  showOutsideDays = true,
  disableNavigation = false,
  clearable = false,
}: DatePickerProps) {
  const prefs = useUserPreferencesOptional();
  const order = dateInputOrderFor(prefs?.preferences.dateFormat ?? DEFAULT_USER_PREFERENCES.dateFormat);

  const fieldRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  /** Pointer that last pressed the calendar button: "mouse", "touch" or "pen". */
  const lastPointerRef = React.useRef("");
  /** Send focus into the calendar's days once it is open (it was opened from the keyboard). */
  const focusDaysOnOpenRef = React.useRef(false);
  /** Put focus back in the text when the calendar closes. */
  const refocusInputRef = React.useRef(false);

  const [open, setOpen] = React.useState(false);
  const [month, setMonth] = React.useState(() => startOfMonth(new Date()));
  /** What is in the text box while it has focus; null when it does not. */
  const [draft, setDraft] = React.useState<string | null>(null);
  const [invalid, setInvalid] = React.useState(false);

  const selected = React.useMemo(() => (value.trim() ? parseYmdToLocalDate(value) : undefined), [value]);

  const display = (ymd: string) => {
    const date = ymd.trim() ? parseYmdToLocalDate(ymd) : undefined;
    if (!date) return "";
    return formatDisplay?.(ymd) ?? date.toLocaleDateString(undefined, { dateStyle: "medium" });
  };
  const parse = (text: string) => parseDateInput(text, { order, reference: selected ?? new Date() });

  const text = draft ?? display(value);
  /** What is typed so far, when it already reads as a date: the calendar follows it. */
  const typed = draft !== null && draft.trim() ? parse(draft) : null;

  const focusDays = () =>
    contentRef.current?.querySelector<HTMLButtonElement>("table button[tabindex='0']")?.focus();

  const setCalendarOpen = (next: boolean) => {
    if (next) setMonth(startOfMonth(typed ?? selected ?? new Date()));
    setOpen(next);
  };

  /**
   * Saves what was typed and returns the new value, or null when it is not a date,
   * which leaves the value as it was.
   */
  const commit = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (raw === display(value)) return value;
    if (!trimmed) {
      if (!clearable) return null;
      if (value) onChange("");
      return "";
    }
    const date = parse(trimmed);
    if (!date) return null;
    const ymd = formatYmdLocal(date);
    if (ymd !== value) onChange(ymd);
    return ymd;
  };

  return (
    <Popover modal={false} open={open} onOpenChange={setCalendarOpen}>
      <PopoverAnchor asChild>
        <div
          ref={fieldRef}
          title={title}
          className={cn(
            "flex h-10 w-full items-center rounded-xl border border-input bg-background text-base ring-offset-background transition-[border-color,box-shadow] duration-150 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-ring/25 md:text-sm",
            open && "border-primary/50 ring-2 ring-ring/25",
            invalid && "border-destructive ring-2 ring-destructive/20 focus-within:border-destructive focus-within:ring-destructive/20",
            disabled && "cursor-not-allowed opacity-50",
            className,
            triggerClassName
          )}
        >
          <PopoverTrigger asChild>
            <button
              type="button"
              disabled={disabled}
              aria-label={open ? "Close calendar" : "Open calendar"}
              onPointerDown={(e) => {
                lastPointerRef.current = e.pointerType;
              }}
              onClick={(e) => {
                const fromKeyboard = e.detail === 0;
                const fromTouch = !fromKeyboard && lastPointerRef.current !== "mouse";
                focusDaysOnOpenRef.current = fromKeyboard;
                refocusInputRef.current = fromKeyboard || (!fromTouch && document.activeElement === inputRef.current);
                // Put the on-screen keyboard away so the calendar has the screen.
                if (fromTouch && document.activeElement === inputRef.current) inputRef.current?.blur();
              }}
              className="tap-target flex h-full shrink-0 items-center rounded-l-xl pl-3 pr-2 text-muted-foreground outline-none transition-colors hover:text-primary focus-visible:text-primary disabled:pointer-events-none data-[state=open]:text-primary"
            >
              <CalendarDays className="size-4" aria-hidden />
            </button>
          </PopoverTrigger>

          <input
            ref={inputRef}
            id={id}
            type="text"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="done"
            disabled={disabled}
            value={text}
            placeholder={draft !== null ? DATE_INPUT_HINT[order] : placeholder}
            aria-invalid={invalid || undefined}
            onPointerDown={(e) => {
              if (e.pointerType !== "mouse" || open || disabled) return;
              focusDaysOnOpenRef.current = false;
              refocusInputRef.current = true;
              setCalendarOpen(true);
            }}
            onFocus={() => {
              setDraft(display(value));
              setInvalid(false);
            }}
            onChange={(e) => {
              const next = e.target.value;
              setDraft(next);
              setInvalid(false);
              const date = next.trim() ? parse(next) : null;
              if (date) setMonth(startOfMonth(date));
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const saved = commit(text);
                if (saved === null) {
                  setInvalid(true);
                  return;
                }
                setDraft(display(saved));
                setOpen(false);
              } else if (e.key === "ArrowDown" && !disableNavigation) {
                e.preventDefault();
                refocusInputRef.current = true;
                if (open) {
                  focusDays();
                } else {
                  focusDaysOnOpenRef.current = true;
                  setCalendarOpen(true);
                }
              } else if (e.key === "Escape" && !open && draft !== null) {
                setDraft(display(value));
                setInvalid(false);
              }
            }}
            onBlur={() => {
              // A typo leaves the date as it was.
              if (draft !== null) commit(draft);
              setDraft(null);
              setInvalid(false);
            }}
            className={cn(
              "h-full min-w-0 flex-1 bg-transparent pr-3 outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
              clearable && value && "pr-1"
            )}
          />

          {clearable && value && !disabled && (
            <button
              type="button"
              aria-label="Clear date"
              title="Clear date"
              onClick={() => {
                onChange("");
                setDraft((d) => (d === null ? null : ""));
                setInvalid(false);
              }}
              className="tap-target mr-2 flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          )}
        </div>
      </PopoverAnchor>

      <PopoverContent
        ref={contentRef}
        className={cn("w-auto border-0 bg-transparent p-0 shadow-none", contentZIndexClass)}
        align="start"
        sideOffset={6}
        collisionPadding={8}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          if (focusDaysOnOpenRef.current) focusDays();
          focusDaysOnOpenRef.current = false;
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          if (refocusInputRef.current) inputRef.current?.focus({ preventScroll: true });
          refocusInputRef.current = false;
        }}
        onInteractOutside={(e) => {
          // The field is part of the picker: clicking or typing in it keeps the calendar open.
          if (fieldRef.current?.contains(e.target as Node)) {
            e.preventDefault();
            return;
          }
          refocusInputRef.current = false;
        }}
      >
        <Calendar
          mode="single"
          required
          selected={typed ?? selected}
          onSelect={(d) => {
            const ymd = formatYmdLocal(d);
            if (ymd !== value) onChange(ymd);
            setDraft((current) => (current === null ? null : display(ymd)));
            setInvalid(false);
            setOpen(false);
          }}
          month={month}
          onMonthChange={setMonth}
          showOutsideDays={showOutsideDays}
          disableNavigation={disableNavigation}
        />
      </PopoverContent>
    </Popover>
  );
}
