import Decimal from "decimal.js";

import { parse } from "@/lib/db/money";

const MAX_QTY = new Decimal(999);

export function parseQty(qty: string): Decimal | null {
  try {
    const value = parse(qty.trim());
    if (value.lte(0) || value.gt(MAX_QTY)) return null;
    return value;
  } catch {
    return null;
  }
}

export function formatQty(value: Decimal): string {
  return value.toDecimalPlaces(4, Decimal.ROUND_HALF_UP).toString();
}

export function addQty(current: string | null, qty: string): string | null {
  const next = parseQty(qty);
  if (!next) return current;
  if (!current) return formatQty(next);
  const existing = parseQty(current);
  if (!existing) return formatQty(next);
  const sum = existing.plus(next);
  return formatQty(sum.gt(MAX_QTY) ? MAX_QTY : sum);
}

export function nextQty(qty: string): string | null {
  const value = parseQty(qty);
  return value ? formatQty(value) : null;
}

export function stepQty(qty: string, delta: 1 | -1): string | null {
  const current = parseQty(qty) ?? new Decimal(0);
  const next = current.plus(delta);
  if (next.lte(0)) return null;
  if (next.gt(MAX_QTY)) return formatQty(MAX_QTY);
  return formatQty(next);
}

export function countItems(lines: { qty: string }[]): string {
  let total = new Decimal(0);
  for (const line of lines) {
    const qty = parseQty(line.qty);
    if (qty) total = total.plus(qty);
  }
  if (total.gt(99)) return "99+";
  return total.isInteger() ? total.toFixed(0) : formatQty(total);
}

export function subtotal(lines: { price: string | null; qty: string }[]): string | null {
  let sum = new Decimal(0);
  let priced = false;
  for (const line of lines) {
    if (!line.price) continue;
    const qty = parseQty(line.qty);
    if (!qty) continue;
    try {
      sum = sum.plus(parse(line.price).times(qty));
      priced = true;
    } catch {
      return null;
    }
  }
  return priced ? sum.toString() : null;
}
