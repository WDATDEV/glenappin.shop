import Decimal from "decimal.js";

const DECIMAL_STRING = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;
const SHOP_LOCALE = "en-GB";

/** Parse a decimal money string. Never coerces through Number. */
export function parse(money: string): Decimal {
  const value = money.trim();
  if (!DECIMAL_STRING.test(value)) {
    throw new Error("Money must be a decimal string");
  }
  return new Decimal(value);
}

/**
 * Format a decimal money string in the shop locale.
 * Fraction digits come from the currency. The amount itself stays a Decimal.
 */
export function fmt(money: string, currency: string): string {
  const value = parse(money);
  const formatter = new Intl.NumberFormat(SHOP_LOCALE, {
    style: "currency",
    currency,
  });
  const { minimumFractionDigits = 0, maximumFractionDigits = 0 } =
    formatter.resolvedOptions();
  const digits = Math.max(minimumFractionDigits, maximumFractionDigits);
  const rounded = value.toDecimalPlaces(digits, Decimal.ROUND_HALF_UP);
  const negative = rounded.isNegative() && !rounded.isZero();
  const fixed = rounded.abs().toFixed(digits);
  const [whole = "0", fraction = ""] = fixed.split(".");
  const grouped = groupThousands(whole, groupSeparator(formatter));
  const sample = formatter.formatToParts(negative ? -1 : 1);

  let formatted = "";
  for (const part of sample) {
    switch (part.type) {
      case "integer":
        formatted += grouped;
        break;
      case "group":
        break;
      case "decimal":
        formatted += fraction.length > 0 ? part.value : "";
        break;
      case "fraction":
        formatted += fraction;
        break;
      default:
        formatted += part.value;
        break;
    }
  }

  return formatted;
}

function groupSeparator(formatter: Intl.NumberFormat): string {
  const group = formatter
    .formatToParts(1000)
    .find((part) => part.type === "group");
  return group?.value ?? ",";
}

function groupThousands(integer: string, separator: string): string {
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}
