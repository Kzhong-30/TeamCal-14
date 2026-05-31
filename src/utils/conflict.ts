import type { CalendarEvent } from '../types';

function getDateKey(date: Date | string): string {
  const d = new Date(date);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function getEventsByDate(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const eventsByDate = new Map<string, CalendarEvent[]>();
  
  events.forEach(event => {
    const startKey = getDateKey(event.start);
    if (!eventsByDate.has(startKey)) {
      eventsByDate.set(startKey, []);
    }
    eventsByDate.get(startKey)!.push(event);
  });
  
  return eventsByDate;
}

export function checkTimeConflict(
  event1: { start: Date | string; end: Date | string; allDay?: boolean; seriesId?: string },
  event2: { start: Date | string; end: Date | string; allDay?: boolean; seriesId?: string }
): boolean {
  try {
    if (event1.seriesId && event2.seriesId && event1.seriesId === event2.seriesId) {
      return false;
    }

    const start1 = new Date(event1.start).getTime();
    const end1 = new Date(event1.end).getTime();
    const start2 = new Date(event2.start).getTime();
    const end2 = new Date(event2.end).getTime();

    if (isNaN(start1) || isNaN(end1) || isNaN(start2) || isNaN(end2)) {
      return false;
    }

    if (event1.allDay && event2.allDay) {
      const startDate1 = new Date(event1.start);
      startDate1.setHours(0, 0, 0, 0);
      const endDate1 = new Date(event1.end);
      endDate1.setHours(0, 0, 0, 0);
      const startDate2 = new Date(event2.start);
      startDate2.setHours(0, 0, 0, 0);
      const endDate2 = new Date(event2.end);
      endDate2.setHours(0, 0, 0, 0);

      return startDate1.getTime() < endDate2.getTime() && startDate2.getTime() < endDate1.getTime();
    }

    return start1 < end2 && start2 < end1;
  } catch (error) {
    console.error('Error checking time conflict:', error);
    return false;
  }
}

export function findConflicts(
  events: CalendarEvent[],
  excludeId?: string
): Map<string, string[]> {
  const conflicts = new Map<string, string[]>();

  try {
    const eventsByDate = getEventsByDate(events);
    
    eventsByDate.forEach((dateEvents) => {
      for (let i = 0; i < dateEvents.length; i++) {
        for (let j = i + 1; j < dateEvents.length; j++) {
          const event1 = dateEvents[i];
          const event2 = dateEvents[j];

          if (excludeId && (event1.id === excludeId || event2.id === excludeId)) {
            continue;
          }

          if (checkTimeConflict(event1, event2)) {
            if (!conflicts.has(event1.id)) {
              conflicts.set(event1.id, []);
            }
            if (!conflicts.has(event2.id)) {
              conflicts.set(event2.id, []);
            }
            if (!conflicts.get(event1.id)!.includes(event2.id)) {
              conflicts.get(event1.id)!.push(event2.id);
            }
            if (!conflicts.get(event2.id)!.includes(event1.id)) {
              conflicts.get(event2.id)!.push(event1.id);
            }
          }
        }
      }
    });
  } catch (error) {
    console.error('Error finding conflicts:', error);
  }

  return conflicts;
}

export function getConflictEventTitles(
  events: CalendarEvent[],
  conflictIds: string[]
): string[] {
  return conflictIds
    .map(id => events.find(e => e.id === id)?.title || '')
    .filter(Boolean);
}
