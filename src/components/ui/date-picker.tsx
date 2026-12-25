"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

type DatePickerProps = {
  /** ISO date string, e.g. "2026-06-02" */
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
};

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseValue(value?: string): Date | null {
  if (!value) return null;
  const parsed = parseISO(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function DatePicker({ value, onChange, placeholder = "Pick a date", className }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = useMemo(() => parseValue(value), [value]);
  const [viewMonth, setViewMonth] = useState<Date>(selected ?? new Date());
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  // Keep the visible month in sync when the selected value changes externally.
  const [syncedValue, setSyncedValue] = useState(value);
  if (syncedValue !== value) {
    setSyncedValue(value);
    if (selected) setViewMonth(selected);
  }

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const days = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(viewMonth));
    const gridEnd = endOfWeek(endOfMonth(viewMonth));
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [viewMonth]);

  const select = (day: Date) => {
    onChange(format(day, "yyyy-MM-dd"));
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className ?? ""}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={popoverId}
        className="input-base flex w-full items-center gap-2 text-left"
      >
        <Calendar size={15} className="shrink-0 text-[var(--foreground-muted)]" />
        <span className={selected ? "" : "text-[var(--foreground-muted)]"}>
          {selected ? format(selected, "EEE, dd MMM yyyy") : placeholder}
        </span>
      </button>

      {open && (
        <div
          id={popoverId}
          role="dialog"
          aria-label="Choose date"
          className="absolute left-0 top-[calc(100%+0.5rem)] z-30 w-[19rem] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-xl"
        >
          <div className="flex items-center justify-between px-1 pb-2">
            <button
              type="button"
              onClick={() => setViewMonth((m) => subMonths(m, 1))}
              aria-label="Previous month"
              className="grid h-8 w-8 place-items-center rounded-lg text-[var(--foreground-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="text-sm font-semibold">{format(viewMonth, "MMMM yyyy")}</span>
            <button
              type="button"
              onClick={() => setViewMonth((m) => addMonths(m, 1))}
              aria-label="Next month"
              className="grid h-8 w-8 place-items-center rounded-lg text-[var(--foreground-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 pb-1">
            {WEEKDAYS.map((d) => (
              <div key={d} className="grid h-8 place-items-center text-xs font-medium text-[var(--foreground-muted)]">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {days.map((day) => {
              const inMonth = isSameMonth(day, viewMonth);
              const isSelected = selected ? isSameDay(day, selected) : false;
              const today = isToday(day);
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => select(day)}
                  aria-pressed={isSelected}
                  className={[
                    "grid h-9 w-full place-items-center rounded-lg text-sm transition",
                    isSelected
                      ? "gradient-brand font-semibold text-white shadow-sm"
                      : inMonth
                        ? "text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                        : "text-[var(--foreground-muted)] opacity-50 hover:bg-[var(--surface-muted)]",
                    !isSelected && today ? "ring-1 ring-[var(--brand)]" : "",
                  ].join(" ")}
                >
                  {format(day, "d")}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-[var(--border)] pt-2">
            <button
              type="button"
              onClick={() => onChange("")}
              className="rounded-lg px-2 py-1 text-xs font-medium text-[var(--foreground-muted)] transition hover:text-[var(--foreground)]"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => select(new Date())}
              className="rounded-lg px-2 py-1 text-xs font-medium text-[var(--brand-strong)] transition hover:underline dark:text-[var(--brand)]"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
