import { parse } from "@/lib/db/money";

export function decimalChanged(cached: string | null, live: string | null): boolean {
  if (cached == null && live == null) return false;
  if (cached == null || live == null) return true;
  try {
    return !parse(cached).eq(parse(live));
  } catch {
    return cached.trim() !== live.trim();
  }
}

export function soldOut(tracked: boolean, available: string | null): boolean {
  if (!tracked || available == null) return false;
  try {
    return parse(available).lte(0);
  } catch {
    return false;
  }
}

export function unpriced(price: string | null, currency: string | null): boolean {
  return !price?.trim() || !currency?.trim();
}

export function lowStock(tracked: boolean, available: string | null, qty: string): string | null {
  if (!tracked || available == null || soldOut(tracked, available)) return null;
  try {
    const left = parse(available);
    const wanted = parse(qty);
    if (left.lte(0)) return null;
    if (left.lte(5) || wanted.gt(left)) return `Only ${left.toString()} left`;
  } catch {
    return null;
  }
  return null;
}

export function blocksCheckout(line: {
  price: string | null;
  currency: string | null;
  tracked: boolean;
  available: string | null;
}): boolean {
  return unpriced(line.price, line.currency) || soldOut(line.tracked, line.available);
}
