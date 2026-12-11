"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { Check, ChevronDown, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { getBankLogoSlug } from "@/lib/constants/account-institutions";
import type { AccountRow } from "@/actions/accounts";

const LAST_ACCOUNT_NAMES = ["borrowed"];

function sortAccounts(accounts: AccountRow[]): AccountRow[] {
  return [...accounts].sort((a, b) => {
    const aIsCash = a.account_alias.toLowerCase() === "cash";
    const bIsCash = b.account_alias.toLowerCase() === "cash";
    if (aIsCash !== bIsCash) return aIsCash ? -1 : 1;
    const aLast = LAST_ACCOUNT_NAMES.includes(a.account_alias.toLowerCase()) ? 1 : 0;
    const bLast = LAST_ACCOUNT_NAMES.includes(b.account_alias.toLowerCase()) ? 1 : 0;
    if (aLast !== bLast) return aLast - bLast;
    return a.account_alias.localeCompare(b.account_alias);
  });
}

function AccountIcon({ account }: { account: AccountRow }) {
  const slug = getBankLogoSlug(account.bank_name);
  if (slug) {
    return (
      <Image
        src={`/images/bank-logo/${slug}.webp`}
        alt={account.bank_name}
        width={18}
        height={18}
        className="flex-shrink-0 rounded object-contain"
        unoptimized
      />
    );
  }
  return (
    <span
      className="h-[18px] w-[18px] flex-shrink-0 rounded-md"
      style={{ backgroundColor: account.color }}
    />
  );
}

export function AccountSelect({
  accounts,
  value,
  onChange,
  id,
  placeholder = "Select account",
  allowClear = false,
  triggerClassName,
}: {
  accounts: AccountRow[];
  value: string;
  onChange: (id: string) => void;
  id?: string;
  placeholder?: string;
  /** When true, an explicit "— None —" entry lets users clear the selection. */
  allowClear?: boolean;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  /** The option the arrow keys are on, as an index into `optionIds`. */
  const [activeIndex, setActiveIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const listId = useId();

  const sorted = useMemo(() => sortAccounts(accounts), [accounts]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter((a) =>
      a.account_alias.toLowerCase().includes(q) ||
      a.bank_name.toLowerCase().includes(q) ||
      a.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [sorted, query]);

  /** Every option in list order: "" for "None", then the matching accounts. */
  const optionIds = useMemo(
    () => [...(allowClear ? [""] : []), ...filtered.map((a) => a.id)],
    [allowClear, filtered],
  );
  /** -1 when the search left nothing to land on. */
  const active = activeIndex < optionIds.length ? activeIndex : -1;
  const optionDomId = (index: number) => `${listId}-option-${index}`;

  const selected = accounts.find((a) => a.id === value) ?? null;

  /** Scrolls the list, and only the list, so the option at `index` is in view. */
  function revealOption(index: number) {
    const list = listRef.current;
    const option = list?.querySelector<HTMLElement>(`[data-index="${index}"]`);
    if (!list || !option) return;
    if (option.offsetTop < list.scrollTop) {
      list.scrollTop = option.offsetTop;
    } else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
    }
  }

  function moveActive(index: number) {
    setActiveIndex(index);
    revealOption(index);
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      // Start on the account already picked. The search is empty while closed, so
      // `optionIds` is the whole list here.
      setActiveIndex(Math.max(0, optionIds.indexOf(value)));
    } else {
      setQuery("");
    }
  }

  function handleSelect(nextId: string) {
    onChange(nextId);
    setOpen(false);
    setQuery("");
  }

  function handleSearchKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    const last = optionIds.length - 1;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (last < 0) return;
      if (e.key === "ArrowDown") moveActive(active < 0 ? 0 : Math.min(active + 1, last));
      else moveActive(active < 0 ? last : Math.max(active - 1, 0));
    } else if (e.key === "Enter") {
      // Pick the highlighted account; never submit the form the select sits in.
      e.preventDefault();
      if (active >= 0) handleSelect(optionIds[active]);
    }
  }

  /** What every option shares: its place for the arrow keys, and its highlight. */
  const optionProps = (index: number, optionId: string) => ({
    id: optionDomId(index),
    "data-index": index,
    type: "button" as const,
    role: "option",
    // Focus stays in the search; the arrow keys move the highlight.
    tabIndex: -1,
    "aria-selected": value === optionId,
    onClick: () => handleSelect(optionId),
    onMouseMove: () => {
      if (index !== active) setActiveIndex(index);
    },
    className: cn(
      "flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-none max-sm:min-h-11 max-sm:px-3 max-sm:text-base",
      index === active ? "bg-accent text-accent-foreground" : value === optionId && "bg-accent/60",
    ),
  });
  const accountOffset = allowClear ? 1 : 0;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onKeyDown={(e) => {
            // Enter and Space open it like a click; the arrow keys open it too.
            if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
              e.preventDefault();
              handleOpenChange(true);
            }
          }}
          className={cn(
            "flex h-auto min-h-10 w-full items-center justify-between rounded-xl border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            triggerClassName,
          )}
        >
          {selected ? (
            <div className="flex min-w-0 items-center gap-2">
              <AccountIcon account={selected} />
              <span className="truncate text-sm font-medium">{selected.account_alias}</span>
            </div>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[--radix-popover-trigger-width] min-w-[14rem] p-0"
        onOpenAutoFocus={(e) => {
          // Focus the search rather than the first option, and show the picked account.
          e.preventDefault();
          // preventScroll, as Radix does: the popover is not placed yet on this frame.
          searchInputRef.current?.focus({ preventScroll: true });
          revealOption(active);
        }}
      >
        <div className="flex items-center border-b px-3">
          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" aria-hidden />
          <Input
            ref={searchInputRef}
            id={inputId}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? optionDomId(active) : undefined}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              // Land on the first matching account, past "None".
              setActiveIndex(allowClear && e.target.value.trim() ? 1 : 0);
              if (listRef.current) listRef.current.scrollTop = 0;
            }}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search accounts…"
            className="h-9 border-0 px-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </div>
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Accounts"
          className="relative max-h-64 overflow-y-auto p-1"
        >
          {allowClear && (
            <button {...optionProps(0, "")}>
              <span className="text-muted-foreground">— None —</span>
              {value === "" && <Check className="h-4 w-4 opacity-70" aria-hidden />}
            </button>
          )}
          {filtered.length === 0 ? (
            <p className="px-2 py-3 text-center text-xs text-muted-foreground">
              No accounts match “{query}”.
            </p>
          ) : (
            filtered.map((acc, i) => (
              <button key={acc.id} {...optionProps(i + accountOffset, acc.id)}>
                <span className="flex min-w-0 items-center gap-2">
                  <AccountIcon account={acc} />
                  <span className="truncate">{acc.account_alias}</span>
                </span>
                {value === acc.id && <Check className="h-4 w-4 opacity-70" aria-hidden />}
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
