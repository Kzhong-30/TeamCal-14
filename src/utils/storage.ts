import type { CalendarEvent } from '../types';

const STORAGE_KEY = 'calendar_events';

export function loadEvents(): CalendarEvent[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed.map((e: CalendarEvent) => ({
          ...e,
          start: new Date(e.start),
          end: new Date(e.end)
        }));
      }
    }
  } catch (error) {
    console.error('Failed to load events from localStorage:', error);
  }
  return [];
}

export function saveEvents(events: CalendarEvent[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch (error) {
    console.error('Failed to save events to localStorage:', error);
  }
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export function generateSeriesId(): string {
  return 'series_' + generateId();
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function addMonthsSafe(date: Date, months: number): Date {
  const result = new Date(date);
  const targetMonth = result.getMonth() + months;
  const targetYear = result.getFullYear() + Math.floor(targetMonth / 12);
  const finalMonth = ((targetMonth % 12) + 12) % 12;
  
  const targetDay = result.getDate();
  const daysInTargetMonth = getDaysInMonth(targetYear, finalMonth);
  const finalDay = Math.min(targetDay, daysInTargetMonth);
  
  result.setFullYear(targetYear, finalMonth, finalDay);
  return result;
}

const colors = [
  { bg: '#3b82f6', border: '#2563eb' },
  { bg: '#ef4444', border: '#dc2626' },
  { bg: '#22c55e', border: '#16a34a' },
  { bg: '#f59e0b', border: '#d97706' },
  { bg: '#8b5cf6', border: '#7c3aed' },
  { bg: '#06b6d4', border: '#0891b2' },
  { bg: '#ec4899', border: '#db2777' },
  { bg: '#6366f1', border: '#4f46e5' },
  { bg: '#14b8a6', border: '#0d9488' },
  { bg: '#f97316', border: '#ea580c' },
  { bg: '#a855f7', border: '#9333ea' },
  { bg: '#0ea5e9', border: '#0284c7' },
  { bg: '#84cc16', border: '#65a30d' },
  { bg: '#eab308', border: '#ca8a04' },
  { bg: '#f43f5e', border: '#e11d48' },
  { bg: '#64748b', border: '#475569' },
  { bg: '#10b981', border: '#059669' },
  { bg: '#78716c', border: '#57534e' },
  { bg: '#60a5fa', border: '#3b82f6' },
  { bg: '#fb7185', border: '#f43f5e' },
  { bg: '#2dd4bf', border: '#14b8a6' },
  { bg: '#a3a3a3', border: '#737373' }
];

export function getRandomColor(index: number) {
  return colors[index % colors.length];
}
