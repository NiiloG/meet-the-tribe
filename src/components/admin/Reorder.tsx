"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Move an item one place up or down and persist the new order.
 *
 * Renumbers the whole list rather than swapping two values: existing rows all
 * default sort_order to 0, and swapping two equal numbers changes nothing.
 * Returns the reordered array, or null if the move would fall off either end
 * or the database didn't save it (an RLS refusal updates 0 rows without an
 * error, so each update is checked for the row it should have touched).
 */
export async function moveItem<T extends { id: string }>(
  items: T[],
  index: number,
  dir: -1 | 1,
  sb: SupabaseClient,
  table: string,
  column = "sort_order"
): Promise<T[] | null> {
  const target = index + dir;
  if (target < 0 || target >= items.length) return null;

  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];

  const results = await Promise.all(
    next.map((item, i) => sb.from(table).update({ [column]: i }).eq("id", item.id).select("id"))
  );
  if (results.some((r) => r.error || !r.data?.length)) {
    console.error(`Reorder on ${table} failed`, results.find((r) => r.error)?.error ?? "no rows updated");
    return null;
  }
  return next;
}

const arrowStyle = (disabled: boolean): React.CSSProperties => ({
  background: disabled ? "rgba(0,0,0,.25)" : "rgba(0,0,0,.62)",
  color: disabled ? "rgba(255,255,255,.35)" : "#fff",
  border: "none",
  borderRadius: 6,
  width: 26,
  height: 24,
  fontSize: 13,
  lineHeight: 1,
  padding: 0,
  cursor: disabled ? "default" : "pointer",
  fontFamily: "inherit",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
});

/** Left/right (or up/down) arrow pair for reordering a grid item. */
export function ReorderButtons({
  index,
  count,
  onMove,
  busy = false,
  vertical = false,
}: {
  index: number;
  count: number;
  onMove: (dir: -1 | 1) => void;
  busy?: boolean;
  vertical?: boolean;
}) {
  const atStart = index === 0 || busy;
  const atEnd = index === count - 1 || busy;
  return (
    <div style={{ display: "flex", flexDirection: vertical ? "column" : "row", gap: 4 }}>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); if (!atStart) onMove(-1); }}
        disabled={atStart}
        title="Move earlier"
        style={arrowStyle(atStart)}
      >
        {vertical ? "↑" : "←"}
      </button>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); if (!atEnd) onMove(1); }}
        disabled={atEnd}
        title="Move later"
        style={arrowStyle(atEnd)}
      >
        {vertical ? "↓" : "→"}
      </button>
    </div>
  );
}
