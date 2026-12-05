import Decimal from 'decimal.js';
import { NUMBER_LIMITS } from '../constants/validation';

const VALID_DECIMAL_REGEX = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

/**
 * Checks whether a value can be parsed as a finite decimal number (no alphabets/NaN/Infinity).
 */
export function isValidDecimalInput(v: string | number | undefined | null): boolean {
  if (v === undefined || v === null) return false;
  const str = String(v).trim();
  if (str === '' || !VALID_DECIMAL_REGEX.test(str)) {
    return false;
  }
  try {
    return new Decimal(str).isFinite();
  } catch {
    return false;
  }
}

export interface NumericValidationOptions {
  allowZero?: boolean;
  allowEmpty?: boolean;
}

/**
 * Returns a human-readable validation error message for quantity/amount text fields,
 * or undefined when the input is valid.
 */
export function getNumericFieldError(
  value: string | number | undefined | null,
  options: NumericValidationOptions = {}
): string | undefined {
  const { allowZero = true, allowEmpty = false } = options;
  const trimmed = value === undefined || value === null ? '' : String(value).trim();

  if (trimmed === '') {
    return allowEmpty ? undefined : 'This field is required.';
  }

  if (!isValidDecimalInput(trimmed)) {
    return 'Enter numbers only (e.g. 10 or 10.50).';
  }

  const num = new Decimal(trimmed);
  if (allowZero) {
    if (num.isNegative()) {
      return 'Amount cannot be negative.';
    }
  } else if (num.lte(0)) {
    return 'Must be greater than 0.';
  }

  return undefined;
}

/**
 * Safely constructs a Decimal from unknown/dirty input, falling back to 0 for invalid values.
 */
function safeDecimal(v: string | number | undefined | null): Decimal {
  if (v === undefined || v === null) return new Decimal(0);
  const str = String(v).trim();
  if (str === '' || !VALID_DECIMAL_REGEX.test(str)) {
    return new Decimal(0);
  }
  try {
    const parsed = new Decimal(str);
    return parsed.isFinite() ? parsed : new Decimal(0);
  } catch {
    return new Decimal(0);
  }
}

export function toFixed2(val: string | number | undefined | null): string {
  return safeDecimal(val).toFixed(NUMBER_LIMITS.MONEY_DECIMAL_PLACES);
}

export function toFixed3(val: string | number | undefined | null): string {
  return safeDecimal(val).toFixed(NUMBER_LIMITS.QUANTITY_DECIMAL_PLACES);
}

export function addMoney(a: string | number, b: string | number): string {
  return safeDecimal(a).plus(safeDecimal(b)).toFixed(NUMBER_LIMITS.MONEY_DECIMAL_PLACES);
}

export function subMoney(a: string | number, b: string | number): string {
  return safeDecimal(a).minus(safeDecimal(b)).toFixed(NUMBER_LIMITS.MONEY_DECIMAL_PLACES);
}

export function sumMoney(values: readonly (string | number)[]): string {
  return values
    .reduce<Decimal>((acc, cur) => acc.plus(safeDecimal(cur)), new Decimal(0))
    .toFixed(NUMBER_LIMITS.MONEY_DECIMAL_PLACES);
}

export function multiplyMoney(a: string | number, b: string | number): string {
  return safeDecimal(a).times(safeDecimal(b)).toFixed(NUMBER_LIMITS.MONEY_DECIMAL_PLACES);
}

export function compareMoney(a: string | number, b: string | number): number {
  return safeDecimal(a).comparedTo(safeDecimal(b));
}

export function isZeroMoney(val: string | number | undefined | null): boolean {
  return safeDecimal(val).isZero();
}

export function isPositiveMoney(val: string | number | undefined | null): boolean {
  const dec = safeDecimal(val);
  return dec.isPositive() && !dec.isZero();
}

export function isLessThanOrEqual(a: string | number, b: string | number): boolean {
  return safeDecimal(a).lessThanOrEqualTo(safeDecimal(b));
}
