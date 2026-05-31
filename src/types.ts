export interface CalendarEvent {
  id: string;
  seriesId?: string;
  title: string;
  start: Date | string;
  end: Date | string;
  allDay?: boolean;
  location?: string;
  description?: string;
  repeatRule?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  participants?: string;
  creator?: string;
  backgroundColor?: string;
  borderColor?: string;
}

export interface CalendarEventInput {
  title: string;
  start: Date | string;
  end: Date | string;
  allDay: boolean;
  location: string;
  description: string;
  repeatRule: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  participants: string;
  creator: string;
}

export type RepeatActionType = 'single' | 'all';
