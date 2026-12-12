/**
 * Currency formatting utilities for Indonesian Rupiah.
 *
 * @module currency/format
 * @packageDocumentation
 */

import type { CompactOptions, PercentageOptions, RupiahOptions } from './types';

/**
 * Formats a number as Indonesian Rupiah currency.
 *
 * Provides flexible formatting options including symbol display,
 * decimal places, and custom separators.
 *
 * @param amount - The amount to format
 * @param options - Formatting options
 * @returns Formatted Rupiah string
 *
 * @example
 * Basic formatting:
 * ```typescript
 * formatRupiah(1500000); // 'Rp 1.500.000'
 * ```
 *
 * @example
 * With decimals:
 * ```typescript
 * formatRupiah(1500000.50, { decimal: true }); // 'Rp 1.500.000,50'
 * ```
 *
 * @example
 * Without symbol:
 * ```typescript
 * formatRupiah(1500000, { symbol: false }); // '1.500.000'
 * ```
 *
 * @example
 * Custom separators:
 * ```typescript
 * formatRupiah(1500000, { separator: ',' }); // 'Rp 1,500,000'
 * ```
 *
 * @public
 */
export function formatRupiah(amount: number, options?: RupiahOptions): string {
  const {
    symbol = true,
    decimal = false,
    separator = '.',
    decimalSeparator = ',',
    spaceAfterSymbol = true,
  } = options || {};

  // Default precision: 2 for decimals, 0 otherwise
  const precision =
    options?.precision !== undefined ? options.precision : decimal ? 2 : 0;

  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);

  let result: string;

  if (decimal) {
    const factor = Math.pow(10, precision);
    const rounded = Math.round(absAmount * factor) / factor;

    if (precision > 0) {
      const [intPart, decPart] = rounded.toFixed(precision).split('.');
      const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
      result = `${formattedInt}${decimalSeparator}${decPart}`;
    } else {
      const intPart = rounded.toString();
      result = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
    }
  } else {
    const intAmount = Math.floor(absAmount);
    result = intAmount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  }

  if (symbol) {
    const space = spaceAfterSymbol ? ' ' : '';
    if (isNegative) {
      result = `-Rp${space}${result}`;
    } else {
      result = `Rp${space}${result}`;
    }
  } else if (isNegative) {
    result = `-${result}`;
  }

  return result;
}

/** Compact units, largest first. @internal */
const COMPACT_UNITS: ReadonlyArray<readonly [number, string]> = [
  [1_000_000_000_000, 'triliun'],
  [1_000_000_000, 'miliar'],
  [1_000_000, 'juta'],
  [1_000, 'ribu'],
];

/**
 * Formats a number in compact Indonesian format.
 *
 * Uses Indonesian units: ribu, juta, miliar, triliun.
 * Follows Indonesian grammar rules (e.g., "1 juta" not "1,0 juta").
 *
 * @param amount - The amount to format
 * @param options - Compact formatting options
 * @returns Compact formatted string
 *
 * @example
 * Millions:
 * ```typescript
 * formatCompact(1500000); // 'Rp 1,5 juta'
 * formatCompact(1000000); // 'Rp 1 juta'
 * ```
 *
 * @example
 * Thousands:
 * ```typescript
 * formatCompact(500000); // 'Rp 500 ribu'
 * ```
 *
 * @example
 * Small numbers:
 * ```typescript
 * formatCompact(1500); // 'Rp 1.500'
 * ```
 *
 * @example
 * Without symbol:
 * ```typescript
 * formatCompact(1500000, { symbol: false }); // '1,5 juta'
 * ```
 *
 * @public
 */
export function formatCompact(
  amount: number,
  options?: CompactOptions
): string {
  const { symbol = true, spaceAfterSymbol = true } = options || {};

  const isNegative = amount < 0;
  const abs = Math.abs(amount);

  let result: string;

  // Below 100.000 the amount is shown as whole Rupiah, so round first:
  // fractions never leak through ("Rp 12.346", not "Rp 12.345.678").
  const whole = Math.round(abs);

  if (whole < 100_000) {
    result = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  } else {
    // Pick the unit from the largest size that fits, then bump to the next
    // unit if rounding to one decimal reaches 1000 ("1000 ribu" -> "1 juta").
    let i = COMPACT_UNITS.findIndex(([size]) => abs >= size);
    if (i > 0 && Math.round((abs / COMPACT_UNITS[i][0]) * 10) / 10 >= 1000) {
      i -= 1;
    }
    const [size, unit] = COMPACT_UNITS[i];
    result = formatCompactValue(abs / size, unit);
  }

  if (symbol) {
    const space = spaceAfterSymbol ? ' ' : '';
    if (isNegative) {
      result = `-Rp${space}${result}`;
    } else {
      result = `Rp${space}${result}`;
    }
  } else if (isNegative) {
    result = `-${result}`;
  }

  return result;
}

/**
 * Formats a value with Indonesian unit, applying grammar rules.
 *
 * Automatically removes trailing ".0" to follow proper Indonesian grammar.
 * For example: "1 juta" instead of "1,0 juta".
 *
 * @param value - The numeric value to format
 * @param unit - The Indonesian unit (ribu, juta, miliar, triliun)
 * @returns Formatted string with unit
 * @internal
 */
function formatCompactValue(value: number, unit: string): string {
  const rounded = Math.round(value * 10) / 10;

  if (rounded % 1 === 0) {
    return `${rounded.toFixed(0)} ${unit}`;
  }

  return `${rounded.toString().replace('.', ',')} ${unit}`;
}

/**
 * Formats a number as an Indonesian percentage string.
 *
 * Uses Indonesian conventions: comma as decimal separator.
 *
 * @param value - The decimal value (0-1) to format as percentage
 * @param options - Formatting options
 * @returns Formatted percentage string
 *
 * @example
 * Basic formatting:
 * ```typescript
 * formatPercentage(0.115); // '11,5%'
 * ```
 *
 * @example
 * Custom decimals:
 * ```typescript
 * formatPercentage(0.1152, { decimals: 2 }); // '11,52%'
 * ```
 *
 * @example
 * Without symbol:
 * ```typescript
 * formatPercentage(0.11, { symbol: false }); // '11'
 * ```
 *
 * @example
 * isPercentage mode (value already in percentage form):
 * ```typescript
 * formatPercentage(11.5, { isPercentage: true }); // '11,5%'
 * ```
 *
 * @public
 */
export function formatPercentage(
  value: number,
  options?: PercentageOptions
): string {
  const {
    decimals = 1,
    symbol = true,
    decimalSeparator = ',',
    isPercentage = false,
  } = options || {};

  if (!Number.isFinite(value) || Number.isNaN(value)) {
    const prefix = value < 0 ? '-' : '';
    return symbol ? `${prefix}0%` : `${prefix}0`;
  }

  const percentageValue = isPercentage ? value : value * 100;

  const isNegative = percentageValue < 0;
  const absValue = Math.abs(percentageValue);

  const factor = Math.pow(10, decimals);
  const rounded = Math.round(absValue * factor) / factor;

  let formatted: string;
  if (decimals === 0) {
    formatted = Math.round(rounded).toString();
  } else {
    formatted = rounded.toFixed(decimals).replace('.', decimalSeparator);

    if (!formatted.includes(decimalSeparator)) {
      formatted = rounded.toString();
    } else if (formatted.endsWith(`${decimalSeparator}0`)) {
      formatted = formatted.slice(0, -2);
    }
  }

  const prefix = isNegative ? '-' : '';
  const suffix = symbol ? '%' : '';

  return `${prefix}${formatted}${suffix}`;
}
