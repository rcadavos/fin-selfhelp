"use client"

import * as React from "react"
import {
  DayPicker,
  getDefaultClassNames,
  type DayButton,
  type Locale,
} from "react-day-picker"
import { CalendarCheck, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  CALENDAR_MONTH_SLIDE_MS,
  CALENDAR_MONTH_SLIDE_PX,
  CALENDAR_ROW_STAGGER_MS,
  CALENDAR_SLIDE_EASING,
  CALENDAR_YEAR_PAGE_LEAD,
  CALENDAR_YEARS_PER_PAGE,
} from "@/lib/constants/calendar"

/** Days of a month, the twelve months of a year, or a page of years. */
type CalendarView = "days" | "months" | "years"

type CalendarProps = React.ComponentProps<typeof DayPicker> & {
  /** The Today shortcut and the selected-date chip under the grid. Default true. */
  showFooter?: boolean
}

/** Months counted from year 0, so a month step is plain arithmetic. */
const monthIndex = (d: Date) => d.getFullYear() * 12 + d.getMonth()
const monthFromIndex = (i: number) => new Date(Math.floor(i / 12), ((i % 12) + 12) % 12, 1)
const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1)

/**
 * The app's calendar. It always shows six weeks, so it keeps the same height from
 * month to month and the arrows never move out from under the pointer, and a popover
 * holding it never flips sides. Tap the month or the year in the header to jump
 * straight to another one.
 *
 * Shows one month at a time: `numberOfMonths` is not supported.
 */
function Calendar(props: CalendarProps) {
  const {
    className,
    classNames,
    showOutsideDays = true,
    fixedWeeks = true,
    locale,
    components,
    month: monthProp,
    defaultMonth,
    onMonthChange,
    startMonth,
    endMonth,
    disableNavigation,
    showFooter = true,
    ...dayPickerProps
  } = props
  const defaultClassNames = getDefaultClassNames()
  const selectedDate =
    props.mode === "single" && props.selected instanceof Date ? props.selected : undefined

  const [today] = React.useState(() => new Date())
  const [innerMonth, setInnerMonth] = React.useState(() =>
    startOfMonth(defaultMonth ?? selectedDate ?? today)
  )
  const month = monthProp ? startOfMonth(monthProp) : innerMonth
  const shownIndex = monthIndex(month)
  const minIndex = startMonth ? monthIndex(startMonth) : -Infinity
  const maxIndex = endMonth ? monthIndex(endMonth) : Infinity
  const minYear = startMonth?.getFullYear() ?? -Infinity
  const maxYear = endMonth?.getFullYear() ?? Infinity

  const goToMonth = (target: Date) => {
    const next = monthFromIndex(Math.min(Math.max(monthIndex(target), minIndex), maxIndex))
    if (!monthProp) setInnerMonth(next)
    onMonthChange?.(next)
  }

  const [view, setView] = React.useState<CalendarView>("days")
  /** The year the month and year pickers are looking at. */
  const [browseYear, setBrowseYear] = React.useState(() => month.getFullYear())
  const [yearPageStart, setYearPageStart] = React.useState(() => month.getFullYear())

  const toggleView = (next: Exclude<CalendarView, "days">) => {
    if (view === next) {
      setView("days")
      return
    }
    const year = view === "days" ? month.getFullYear() : browseYear
    setBrowseYear(year)
    if (next === "years") setYearPageStart(year - CALENDAR_YEAR_PAGE_LEAD)
    setView(next)
  }

  const pickMonth = (monthOfYear: number) => {
    goToMonth(new Date(browseYear, monthOfYear, 1))
    setView("days")
  }

  const pickYear = (year: number) => {
    setBrowseYear(year)
    setView("months")
  }

  const jumpTo = (date: Date) => {
    goToMonth(date)
    setView("days")
  }

  // Slide the new month's weeks in from the side you are heading to, a row at a time.
  const daysRef = React.useRef<HTMLDivElement>(null)
  const lastShownIndexRef = React.useRef(shownIndex)
  React.useLayoutEffect(() => {
    const previous = lastShownIndexRef.current
    lastShownIndexRef.current = shownIndex
    if (previous === shownIndex) return
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return
    const rows = daysRef.current?.querySelectorAll<HTMLElement>("tbody > tr")
    if (!rows || typeof rows[0]?.animate !== "function") return
    const offset = (shownIndex > previous ? 1 : -1) * CALENDAR_MONTH_SLIDE_PX
    rows.forEach((row, i) => {
      row.animate(
        [
          { opacity: 0, transform: `translateX(${offset}px)` },
          { opacity: 1, transform: "translateX(0)" },
        ],
        {
          duration: CALENDAR_MONTH_SLIDE_MS,
          delay: i * CALENDAR_ROW_STAGGER_MS,
          easing: CALENDAR_SLIDE_EASING,
          fill: "backwards",
        }
      )
    })
  }, [shownIndex])

  const monthName = month.toLocaleString(locale?.code, { month: "long" })
  const yearLabel =
    view === "years"
      ? `${yearPageStart} – ${yearPageStart + CALENDAR_YEARS_PER_PAGE - 1}`
      : String(view === "months" ? browseYear : month.getFullYear())

  const nav =
    view === "days"
      ? {
          previous: { label: "Previous month", disabled: shownIndex <= minIndex, go: () => goToMonth(monthFromIndex(shownIndex - 1)) },
          next: { label: "Next month", disabled: shownIndex >= maxIndex, go: () => goToMonth(monthFromIndex(shownIndex + 1)) },
        }
      : view === "months"
        ? {
            previous: { label: "Previous year", disabled: browseYear - 1 < minYear, go: () => setBrowseYear((y) => y - 1) },
            next: { label: "Next year", disabled: browseYear + 1 > maxYear, go: () => setBrowseYear((y) => y + 1) },
          }
        : {
            previous: {
              label: "Earlier years",
              disabled: yearPageStart - 1 < minYear,
              go: () => setYearPageStart((s) => s - CALENDAR_YEARS_PER_PAGE),
            },
            next: {
              label: "Later years",
              disabled: yearPageStart + CALENDAR_YEARS_PER_PAGE > maxYear,
              go: () => setYearPageStart((s) => s + CALENDAR_YEARS_PER_PAGE),
            },
          }

  const monthItems: PickerItem[] = Array.from({ length: 12 }, (_, i) => {
    const index = browseYear * 12 + i
    return {
      value: i,
      label: new Date(browseYear, i, 1).toLocaleString(locale?.code, { month: "short" }),
      current: index === shownIndex,
      today: index === monthIndex(today),
      disabled: index < minIndex || index > maxIndex,
    }
  })
  const yearItems: PickerItem[] = Array.from({ length: CALENDAR_YEARS_PER_PAGE }, (_, i) => {
    const year = yearPageStart + i
    return {
      value: year,
      label: String(year),
      current: year === browseYear,
      today: year === today.getFullYear(),
      disabled: year < minYear || year > maxYear,
    }
  })

  const todayOutOfRange = monthIndex(today) < minIndex || monthIndex(today) > maxIndex
  const showingToday = view === "days" && shownIndex === monthIndex(today)
  const selectedLabel = selectedDate?.toLocaleDateString(locale?.code, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })

  return (
    <div
      data-slot="calendar"
      className={cn(
        "group/calendar relative isolate w-fit min-w-[18.5rem] overflow-hidden surface border border-border/80 bg-popover p-3 text-popover-foreground",
        "shadow-[0_24px_48px_-20px_hsl(var(--primary)/0.35),0_2px_8px_-2px_hsl(var(--foreground)/0.08)]",
        "[--cell-size:2.25rem] [@media(pointer:coarse)]:[--cell-size:2.5rem]",
        className
      )}
    >
      {/* A soft wash of the brand green behind the header. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 bg-gradient-to-b from-primary/[0.09] via-primary/[0.03] to-transparent"
      />

      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center">
          <CaptionPill
            label={monthName}
            ariaLabel={view === "months" ? "Back to days" : `Choose a month, ${monthName} shown`}
            active={view === "months"}
            interactive={!disableNavigation}
            onClick={() => toggleView("months")}
            className="text-foreground"
          />
          <CaptionPill
            label={yearLabel}
            ariaLabel={view === "years" ? "Back to days" : `Choose a year, ${yearLabel} shown`}
            active={view === "years"}
            interactive={!disableNavigation}
            onClick={() => toggleView("years")}
            className="text-primary"
          />
        </div>
        {!disableNavigation && (
          <div className="flex shrink-0 items-center gap-1">
            <NavButton {...nav.previous} icon={ChevronLeftIcon} />
            <NavButton {...nav.next} icon={ChevronRightIcon} />
          </div>
        )}
      </div>

      <div className="relative">
        <div ref={daysRef} className={cn(view !== "days" && "invisible")}>
          <DayPicker
            {...dayPickerProps}
            locale={locale}
            showOutsideDays={showOutsideDays}
            fixedWeeks={fixedWeeks}
            month={month}
            onMonthChange={goToMonth}
            startMonth={startMonth}
            endMonth={endMonth}
            disableNavigation={disableNavigation}
            hideNavigation
            captionLayout="label"
            classNames={{
              root: cn("w-full", defaultClassNames.root),
              months: cn("relative flex flex-col", defaultClassNames.months),
              month: cn("flex w-full flex-col", defaultClassNames.month),
              // The header above replaces it; it stays for screen readers, which announce the month.
              month_caption: "sr-only",
              month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
              weekdays: cn("flex", defaultClassNames.weekdays),
              weekday: cn(
                "flex-1 pb-1.5 text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground/80 select-none",
                defaultClassNames.weekday
              ),
              week: cn("mt-1 flex w-full", defaultClassNames.week),
              week_number_header: cn(
                "w-[var(--cell-size)] select-none",
                defaultClassNames.week_number_header
              ),
              week_number: cn(
                "text-[0.8rem] text-muted-foreground select-none",
                defaultClassNames.week_number
              ),
              day: cn(
                "group/day relative aspect-square h-full w-full p-0 text-center select-none",
                defaultClassNames.day
              ),
              range_start: cn(
                "relative isolate z-0 rounded-l-full bg-primary/10 after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-primary/10",
                defaultClassNames.range_start
              ),
              range_middle: cn("rounded-none bg-primary/10", defaultClassNames.range_middle),
              range_end: cn(
                "relative isolate z-0 rounded-r-full bg-primary/10 after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-primary/10",
                defaultClassNames.range_end
              ),
              hidden: cn("invisible", defaultClassNames.hidden),
              ...classNames,
            }}
            components={{
              DayButton: ({ ...dayProps }) => <CalendarDayButton locale={locale} {...dayProps} />,
              WeekNumber: ({ children, ...weekProps }) => (
                <td {...weekProps}>
                  <div className="flex size-[var(--cell-size)] items-center justify-center text-center">
                    {children}
                  </div>
                </td>
              ),
              ...components,
            }}
          />
        </div>

        {view === "months" && <PickerGrid items={monthItems} onPick={pickMonth} />}
        {view === "years" && <PickerGrid items={yearItems} onPick={pickYear} />}
      </div>

      {showFooter && !disableNavigation && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
          <button
            type="button"
            onClick={() => jumpTo(today)}
            disabled={todayOutOfRange}
            className={cn(
              "tap-target inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-primary outline-none transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40",
              showingToday && "text-primary/60"
            )}
          >
            <span aria-hidden className="size-1.5 rounded-full bg-current" />
            Today
          </button>
          {selectedDate && selectedLabel && (
            <button
              type="button"
              onClick={() => jumpTo(selectedDate)}
              aria-label={`Show the selected date, ${selectedLabel}`}
              className="tap-target inline-flex h-8 min-w-0 items-center gap-1.5 rounded-full bg-muted/70 px-2.5 text-xs font-medium text-foreground/80 outline-none transition-colors hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <CalendarCheck className="size-3.5 shrink-0 text-primary" aria-hidden />
              <span className="truncate">{selectedLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** Month or year in the header: tap it to pick another one. */
function CaptionPill({
  label,
  ariaLabel,
  active,
  interactive,
  onClick,
  className,
}: {
  label: string
  ariaLabel: string
  active: boolean
  interactive: boolean
  onClick: () => void
  className?: string
}) {
  const text = (
    <span
      key={label}
      className="animate-in fade-in-0 slide-in-from-bottom-1 duration-200 motion-reduce:animate-none"
    >
      {label}
    </span>
  )

  if (!interactive) {
    return <span className={cn("px-2 text-[0.95rem] font-semibold", className)}>{text}</span>
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-expanded={active}
      className={cn(
        "tap-target inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-[0.95rem] font-semibold outline-none transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring/50",
        active && "bg-primary/10",
        className
      )}
    >
      {text}
      <ChevronDownIcon
        aria-hidden
        className={cn(
          "size-3.5 opacity-60 transition-transform duration-200",
          active && "rotate-180 opacity-100"
        )}
      />
    </button>
  )
}

function NavButton({
  label,
  disabled,
  go,
  icon: Icon,
}: {
  label: string
  disabled: boolean
  go: () => void
  icon: typeof ChevronLeftIcon
}) {
  return (
    <button
      type="button"
      onClick={go}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="tap-target inline-flex size-8 items-center justify-center rounded-full border border-border/80 bg-background/80 text-foreground/80 shadow-sm outline-none transition-[background-color,border-color,color,transform] duration-150 hover:border-primary/40 hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-90 disabled:pointer-events-none disabled:opacity-35"
    >
      <Icon className="size-4 rtl:rotate-180" aria-hidden />
    </button>
  )
}

type PickerItem = {
  value: number
  label: string
  /** The month or year the calendar is on. */
  current: boolean
  /** Holds today. */
  today: boolean
  disabled: boolean
}

/** Twelve months or twelve years, laid over the days so the calendar keeps its size. */
function PickerGrid({ items, onPick }: { items: PickerItem[]; onPick: (value: number) => void }) {
  return (
    <div className="absolute inset-0 grid grid-cols-3 grid-rows-4 gap-1.5 animate-in fade-in-0 zoom-in-95 duration-200 motion-reduce:animate-none">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          disabled={item.disabled}
          aria-pressed={item.current}
          onClick={() => onPick(item.value)}
          className={cn(
            "rounded-xl text-sm font-medium outline-none transition-[background-color,color,box-shadow,transform] duration-150 focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-95 disabled:pointer-events-none disabled:opacity-35",
            item.current
              ? "bg-primary font-semibold text-primary-foreground shadow-[0_6px_16px_-6px_hsl(var(--primary)/0.7)]"
              : item.today
                ? "text-primary ring-1 ring-inset ring-primary/40 hover:bg-primary/10"
                : "text-foreground hover:bg-primary/10 hover:text-primary"
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  locale,
  ...props
}: React.ComponentProps<typeof DayButton> & { locale?: Partial<Locale> }) {
  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  const selectedSingle =
    modifiers.selected && !modifiers.range_start && !modifiers.range_end && !modifiers.range_middle
  const rangeEdge = modifiers.range_start || modifiers.range_end

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={selectedSingle}
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        "relative isolate z-10 flex aspect-square size-auto w-full min-w-[var(--cell-size)] flex-col items-center justify-center rounded-full border-0 text-sm font-normal leading-none tabular-nums text-foreground transition-[background-color,color,box-shadow,transform] duration-150 hover:bg-primary/10 hover:text-primary active:scale-90",
        "group-data-[focused=true]/day:ring-2 group-data-[focused=true]/day:ring-ring/50",
        modifiers.outside && "text-muted-foreground/45",
        modifiers.today && "font-semibold text-primary",
        // Today keeps a dot under its number, even once it is picked.
        modifiers.today &&
          "after:absolute after:bottom-[16%] after:left-1/2 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-current",
        (selectedSingle || rangeEdge) &&
          "bg-primary font-semibold text-primary-foreground shadow-[0_6px_16px_-6px_hsl(var(--primary)/0.7)] hover:bg-primary hover:text-primary-foreground",
        modifiers.range_middle && "rounded-none bg-transparent text-primary",
        modifiers.disabled && "pointer-events-none opacity-40",
        className
      )}
      {...props}
    />
  )
}

export { Calendar, CalendarDayButton }
