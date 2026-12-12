/**
 * Date utility functions for display date filtering
 */

import { DateFilterOptions } from '@/types';

const DISPLAY_TIME_ZONE = 'Asia/Tokyo';

/**
 * Get current date in YYYY-MM-DD format
 * @returns Current date string in YYYY-MM-DD format
 */
export function getCurrentDate(now: Date = new Date()): string {
  const dateParts = new Intl.DateTimeFormat('en-US', {
    timeZone: DISPLAY_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const partValues = Object.fromEntries(
    dateParts.map(({ type, value }) => [type, value]),
  );
  const year = partValues.year;
  const month = partValues.month;
  const day = partValues.day;
  return `${year}-${month}-${day}`;
}

/**
 * Format a date string as a short localized date (e.g. "Jan 5, 2025" / "2025年1月5日")
 * @param dateString Date string parsable by Date
 * @param locale Display locale
 * @returns Localized short date string
 */
export function formatShortDate(dateString: string, locale: 'ja' | 'en'): string {
  const date = new Date(dateString);
  return date.toLocaleDateString(locale === 'en' ? 'en-US' : 'ja-JP', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Parse display date string safely
 * @param dateStr Date string in YYYY-MM-DD format
 * @returns Date object or null if parsing fails
 */
export function parseDisplayDate(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    return null;
  }

  const [, yearValue, monthValue, dayValue] = match;
  const year = Number(yearValue);
  const month = Number(monthValue);
  const day = Number(dayValue);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

/**
 * Check if content should be displayed based on display date
 * @param displayDate Display date string in YYYY-MM-DD format
 * @param referenceDate Reference date string (defaults to current date)
 * @returns True if content should be displayed, false otherwise
 */
export function isDisplayable(displayDate: string, referenceDate?: string): boolean {
  const dispDate = parseDisplayDate(displayDate);
  const refDate = parseDisplayDate(referenceDate || getCurrentDate());
  
  // If parsing fails, treat as displayable (fail-safe approach)
  if (!dispDate || !refDate) {
    console.warn(`Date parsing error: displayDate=${displayDate}, referenceDate=${referenceDate}`);
    return true;
  }
  
  return dispDate <= refDate;
}

/**
 * Filter items by display date
 * @param items Array of items with displayDate field
 * @param options Filtering options
 * @returns Filtered array of items
 */
export function filterByDisplayDate<T extends { displayDate: string; toBeAppear?: boolean }>(
  items: T[],
  options: DateFilterOptions = {}
): T[] {
  const { referenceDate, includeToday = true } = options;
  const refDate = referenceDate || getCurrentDate();
  
  return items.filter(item => {
    // If toBeAppear is true, always include the item regardless of displayDate
    if (item.toBeAppear === true) {
      return true;
    }
    
    const dispDate = parseDisplayDate(item.displayDate);
    const refDateObj = parseDisplayDate(refDate);
    
    // If parsing fails, include the item (fail-safe approach)
    if (!dispDate || !refDateObj) {
      console.warn(`Date parsing error for item: displayDate=${item.displayDate}, referenceDate=${refDate}`);
      return true;
    }
    
    if (includeToday) {
      return dispDate <= refDateObj;
    } else {
      return dispDate < refDateObj;
    }
  });
}
