"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/browser";
import { useLocale } from "@/context/LocaleContext";
import DateRangePicker, { type BlockedRange, type DateRange } from "./DateRangePicker";

interface Props {
  communitySlug: string;
}

function formatRange(start: Date, end: Date, lang: "en" | "es") {
  const fmt = (d: Date) =>
    d.toLocaleDateString(lang === "es" ? "es-ES" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  return `${fmt(start)} – ${fmt(end)}`;
}

export default function BookingForm({ communitySlug }: Props) {
  const { t, locale } = useLocale();
  const lang = locale === "es" ? "es" : "en";

  const [submitStatus, setSubmitStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [form, setForm] = useState({ name: "", email: "", guests: "2", notes: "" });
  const [dateRange, setDateRange] = useState<DateRange>({ start: null, end: null });
  const [blockedRanges, setBlockedRanges] = useState<BlockedRange[]>([]);
  const [dateError, setDateError] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await createClient()
        .from("bookings")
        .select("start_date, end_date")
        .eq("community_slug", communitySlug)
        .eq("status", "confirmed")
        .not("start_date", "is", null);

      const ranges: BlockedRange[] = (data ?? [])
        .filter((r) => r.start_date && r.end_date)
        .map((r) => ({
          start: new Date(r.start_date!),
          end:   new Date(r.end_date!),
        }));
      setBlockedRanges(ranges);
    })();
  }, [communitySlug]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!dateRange.start || !dateRange.end) { setDateError(true); return; }
    setDateError(false);
    setSubmitStatus("loading");
    try {
      const sb = createClient();
      const { error } = await sb.from("bookings").insert({
        community_slug: communitySlug,
        guest_name:     form.name,
        guest_email:    form.email,
        travel_dates:   formatRange(dateRange.start, dateRange.end, lang),
        start_date:     dateRange.start.toISOString().split("T")[0],
        end_date:       dateRange.end.toISOString().split("T")[0],
        num_guests:     parseInt(form.guests),
        notes:          form.notes,
        status:         "pending",
      });
      if (error) throw error;
      setSubmitStatus("success");
    } catch {
      setSubmitStatus("error");
    }
  }

  if (submitStatus === "success") {
    return (
      <div className="bg-green/10 border border-green text-green rounded-xl p-6 text-center font-medium">
        {t.booking.success}
      </div>
    );
  }

  const inputClass =
    "w-full border border-cream-dark rounded-xl px-4 py-3 text-ink bg-cream focus:outline-none focus:ring-2 focus:ring-terracotta text-sm";

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
      {/* Name */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-ink-light mb-1">
          {t.booking.name}
        </label>
        <input
          type="text"
          required
          className={inputClass}
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        />
      </div>

      {/* Email */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-ink-light mb-1">
          {t.booking.email}
        </label>
        <input
          type="email"
          required
          className={inputClass}
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
        />
      </div>

      {/* Date range picker */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-ink-light mb-2">
          {t.booking.dates}
        </label>
        <DateRangePicker
          value={dateRange}
          onChange={(r) => { setDateRange(r); setDateError(false); }}
          blockedRanges={blockedRanges}
          lang={lang}
        />
        {dateError && (
          <p className="text-terracotta text-xs mt-1">
            {lang === "es" ? "Elige tus fechas de llegada y salida." : "Please pick your arrival and departure dates."}
          </p>
        )}
        {dateRange.start && dateRange.end && (
          <p style={{ fontSize: 12, color: "#5C564D", marginTop: 6 }}>
            {formatRange(dateRange.start, dateRange.end, lang)}
          </p>
        )}
      </div>

      {/* Guests */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-ink-light mb-1">
          {t.booking.guests}
        </label>
        <input
          type="number"
          min={1}
          required
          className={inputClass}
          value={form.guests}
          onChange={(e) => setForm((f) => ({ ...f, guests: e.target.value }))}
        />
      </div>

      {/* Notes */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-ink-light mb-1">
          {t.booking.notes}
        </label>
        <textarea
          rows={3}
          className={inputClass}
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
        />
      </div>

      {submitStatus === "error" && (
        <p className="text-terracotta text-sm">{t.booking.error}</p>
      )}

      <button
        type="submit"
        disabled={submitStatus === "loading"}
        className="w-full bg-terracotta hover:bg-terracotta-dark disabled:opacity-50 text-cream font-semibold py-3 rounded-full transition-colors"
      >
        {submitStatus === "loading" ? "…" : t.booking.submit}
      </button>
    </form>
  );
}
