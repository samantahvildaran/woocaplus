/** Jalali dates use sortable YYYY-MM-DD strings, so lexical comparison is safe. */
export function isValidDateRange(start: string, end: string): boolean {
  return !start || !end || start <= end;
}

export function hasPersistedNumber(value: string | number | null | undefined): boolean {
  return value !== "" && value !== null && value !== undefined;
}
