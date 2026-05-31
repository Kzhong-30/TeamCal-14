<script setup lang="ts">
import { ref, computed, watch } from 'vue';;;;;;;;;;;
import FullCalendar from '@fullcalendar/vue3';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import zhCnLocale from '@fullcalendar/core/locales/zh-cn';
import type { DateClickArg, EventClickArg, EventInput } from '@fullcalendar/core';
import type { CalendarEvent, CalendarEventInput, RepeatActionType } from './types';
import { loadEvents, saveEvents, generateId, getRandomColor, generateSeriesId, addMonthsSafe } from './utils/storage';
import { findConflicts, getConflictEventTitles } from './utils/conflict';
import EventModal from './components/EventModal.vue';
import Sidebar from './components/Sidebar.vue';
import Toast from './components/Toast.vue';

const calendarRef = ref<InstanceType<typeof FullCalendar>>();
const currentView = ref<'dayGridMonth' | 'timeGridWeek' | 'timeGridDay'>('dayGridMonth');
const events = ref<CalendarEvent[]>(loadEvents());
const modalVisible = ref(false);
const editingEvent = ref<CalendarEvent | null>(null);
const defaultStart = ref<Date | string>('');
const defaultEnd = ref<Date | string>('');
const defaultAllDay = ref(false);
const creatorFilter = ref('');
const isLoading = ref(true);

const toastVisible = ref(false);
const toastMessage = ref('');
const toastType = ref<'success' | 'error' | 'warning'>('success');

const tooltipVisible = ref(false);
const tooltipContent = ref('');
const tooltipX = ref(0);
const tooltipY = ref(0);

function showToast(message: string, type: 'success' | 'error' | 'warning' = 'success') {
  toastMessage.value = message;
  toastType.value = type;
  toastVisible.value = true;
}

setTimeout(() => {
  isLoading.value = false;
}, 500);

const calendarPlugins = [dayGridPlugin, timeGridPlugin, interactionPlugin];

const conflictedEvents = computed(() => {
  return findConflicts(events.value);
});

const calendarEvents = computed<EventInput[]>(() => {
  return events.value.map(event => {
    const isConflicted = conflictedEvents.value.has(event.id);
    const conflictTitles = isConflicted 
      ? getConflictEventTitles(events.value, conflictedEvents.value.get(event.id) || [])
      : [];
    
    return {
      id: event.id,
      title: event.title,
      start: event.start,
      end: event.end,
      allDay: event.allDay,
      backgroundColor: event.backgroundColor,
      borderColor: isConflicted ? '#ef4444' : event.borderColor,
      extendedProps: {
        location: event.location,
        description: event.description,
        repeatRule: event.repeatRule,
        participants: event.participants,
        creator: event.creator,
        isConflicted,
        conflictTitles
      },
      classNames: isConflicted ? ['conflict-event'] : []
    };
  });
});

watch(events, (newEvents) => {
  saveEvents(newEvents);
}, { deep: true });

function handleDateClick(info: DateClickArg) {
  editingEvent.value = null;
  defaultStart.value = info.date;
  defaultEnd.value = info.date;
  defaultAllDay.value = info.allDay;
  modalVisible.value = true;
}

function handleEventClick(info: EventClickArg) {
  const event = events.value.find(e => e.id === info.event.id);
  if (event) {
    editingEvent.value = event;
    modalVisible.value = true;
  }
}

function handleEventMouseEnter(info: any) {
  const isConflicted = info.event.extendedProps.isConflicted;
  const conflictTitles = info.event.extendedProps.conflictTitles || [];
  
  if (isConflicted && conflictTitles.length > 0) {
    tooltipContent.value = `⚠️ 与以下日程冲突：${conflictTitles.join('、')}`;
    
    const tooltipWidth = 250;
    const tooltipHeight = 40;
    const padding = 20;
    
    let x = info.jsEvent.clientX + 15;
    let y = info.jsEvent.clientY + 15;
    
    if (x + tooltipWidth > window.innerWidth - padding) {
      x = info.jsEvent.clientX - tooltipWidth - 10;
    }
    
    if (y + tooltipHeight > window.innerHeight - padding) {
      y = info.jsEvent.clientY - tooltipHeight - 10;
    }
    
    tooltipX.value = Math.max(padding, x);
    tooltipY.value = Math.max(padding, y);
    tooltipVisible.value = true;
  }
}

function handleEventMouseLeave() {
  tooltipVisible.value = false;
}

function handleEventChange(info: any) {
  const eventIndex = events.value.findIndex(e => e.id === info.event.id);
  if (eventIndex !== -1) {
    const updatedEvent = {
      ...events.value[eventIndex],
      start: info.event.start!,
      end: info.event.end!,
      allDay: info.event.allDay
    };

    if (findConflicts(events.value, info.event.id).has(info.event.id)) {
      info.revert();
      showToast('时间冲突！', 'error');
      return;
    }

    events.value[eventIndex] = updatedEvent;
    showToast('日程已更新', 'success');
  }
}

function generateRepeatEvents(
  baseEvent: Omit<CalendarEvent, 'id'>,
  repeatRule: string,
  seriesId: string,
  startIndex: number = 0
): Omit<CalendarEvent, 'id'>[] {
  const result: Omit<CalendarEvent, 'id'>[] = [];
  
  try {
    const startDate = new Date(baseEvent.start);
    const endDate = new Date(baseEvent.end);
    const duration = endDate.getTime() - startDate.getTime();
    
    const maxOccurrences = 52;
    
    for (let i = startIndex; i < maxOccurrences; i++) {
      let newStart = new Date(startDate);
      
      switch (repeatRule) {
        case 'daily':
          newStart.setDate(startDate.getDate() + i);
          break;
        case 'weekly':
          newStart.setDate(startDate.getDate() + i * 7);
          break;
        case 'monthly':
          newStart = addMonthsSafe(startDate, i);
          break;
        case 'yearly':
          newStart.setFullYear(startDate.getFullYear() + i);
          const targetMonth = startDate.getMonth();
          const daysInTargetMonth = new Date(newStart.getFullYear(), targetMonth + 1, 0).getDate();
          if (newStart.getDate() > daysInTargetMonth) {
            newStart.setDate(daysInTargetMonth);
          }
          break;
        default:
          return [baseEvent];
      }
      
      const newEnd = new Date(newStart.getTime() + duration);
      
      result.push({
        ...baseEvent,
        start: newStart,
        end: newEnd,
        seriesId
      });
    }
  } catch (error) {
    console.error('Error generating repeat events:', error);
  }
  
  return result;
}

function handleSaveEvent(eventInput: CalendarEventInput, repeatAction?: RepeatActionType) {
  try {
    const start = new Date(eventInput.start);
    const end = new Date(eventInput.end);

    if (eventInput.allDay) {
      end.setDate(end.getDate() + 1);
    }

    const newEventData = {
      title: eventInput.title,
      start,
      end,
      allDay: eventInput.allDay,
      location: eventInput.location,
      description: eventInput.description,
      repeatRule: eventInput.repeatRule,
      participants: eventInput.participants,
      creator: eventInput.creator
    };

    if (editingEvent.value) {
      const index = events.value.findIndex(e => e.id === editingEvent.value!.id);
      if (index !== -1) {
        const originalEvent = events.value[index];
        const originalSeriesId = originalEvent.seriesId;
        const originalRepeatRule = originalEvent.repeatRule;
        
        if (repeatAction === 'all' && originalSeriesId) {
          const originalStart = new Date(originalEvent.start);
          const newStartBase = new Date(start);
          const timeOffset = newStartBase.getTime() - originalStart.getTime();
          const newDuration = end.getTime() - start.getTime();
          
          events.value = events.value.map(e => {
            if (e.seriesId === originalSeriesId) {
              const eventOldStart = new Date(e.start);
              const eventNewStart = new Date(eventOldStart.getTime() + timeOffset);
              const eventNewEnd = new Date(eventNewStart.getTime() + newDuration);
              
              return {
                ...e,
                ...newEventData,
                start: eventNewStart,
                end: eventNewEnd,
                repeatRule: eventInput.repeatRule
              };
            }
            return e;
          });
          
          if (eventInput.repeatRule && eventInput.repeatRule !== 'none' && eventInput.repeatRule !== originalRepeatRule) {
            const seriesEvents = events.value.filter(e => e.seriesId === originalSeriesId);
            if (seriesEvents.length > 0) {
              const firstEvent = seriesEvents[0];
              const newSeriesId = generateSeriesId();
              events.value = events.value.filter(e => e.seriesId !== originalSeriesId);
              
              const newRepeatEvents = generateRepeatEvents(
                {
                  ...firstEvent,
                  ...newEventData,
                  start: new Date(firstEvent.start),
                  end: new Date(firstEvent.end),
                  repeatRule: eventInput.repeatRule
                },
                eventInput.repeatRule,
                newSeriesId
              );
              
              newRepeatEvents.forEach(event => {
                events.value.push({
                  id: generateId(),
                  ...event
                });
              });
            }
          }
          
          showToast('重复系列已全部更新', 'success');
        } else {
          events.value[index] = {
            ...events.value[index],
            ...newEventData
          };
          if (repeatAction === 'single') {
            events.value[index].seriesId = undefined;
            events.value[index].repeatRule = undefined;
          }
          showToast('日程已更新', 'success');
        }
      }
    } else {
      const color = getRandomColor(events.value.length);
      
      if (eventInput.repeatRule && eventInput.repeatRule !== 'none') {
        const seriesId = generateSeriesId();
        const repeatEvents = generateRepeatEvents(
          {
            ...newEventData,
            backgroundColor: color.bg,
            borderColor: color.border
          },
          eventInput.repeatRule,
          seriesId
        );
        
        repeatEvents.forEach(event => {
          events.value.push({
            id: generateId(),
            ...event
          });
        });
        showToast('重复系列已创建', 'success');
      } else {
        events.value.push({
          id: generateId(),
          ...newEventData,
          backgroundColor: color.bg,
          borderColor: color.border
        });
        showToast('日程已创建', 'success');
      }
    }

    modalVisible.value = false;
    editingEvent.value = null;
  } catch (error) {
    console.error('Error saving event:', error);
    showToast('保存失败，请重试', 'error');
  }
}

function handleDeleteEvent(id: string, repeatAction?: RepeatActionType) {
  try {
    const event = events.value.find(e => e.id === id);
    
    if (repeatAction === 'all' && event?.seriesId) {
      events.value = events.value.filter(e => e.seriesId !== event.seriesId);
      showToast('重复系列已全部删除', 'success');
    } else {
      events.value = events.value.filter(e => e.id !== id);
      showToast('日程已删除', 'success');
    }
    
    modalVisible.value = false;
    editingEvent.value = null;
  } catch (error) {
    console.error('Error deleting event:', error);
    showToast('删除失败，请重试', 'error');
  }
}

function changeView(view: 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay') {
  currentView.value = view;
  const api = calendarRef.value?.getApi();
  if (api) {
    api.changeView(view);
  }
}

function goToToday() {
  const api = calendarRef.value?.getApi();
  if (api) {
    api.today();
  }
}

function handleSelectEventFromSidebar(event: CalendarEvent) {
  const api = calendarRef.value?.getApi();
  if (api) {
    api.gotoDate(new Date(event.start));
  }
  editingEvent.value = event;
  modalVisible.value = true;
}
</script>

<template>
  <div class="app-container">
    <Sidebar
      :events="events"
      :creator-filter="creatorFilter"
      @update:creator-filter="creatorFilter = $event"
      @select-event="handleSelectEventFromSidebar"
    />
    
    <div class="main-content">
      <div class="toolbar">
        <div class="view-buttons">
          <button
            class="btn"
            :class="{ active: currentView === 'dayGridMonth' }"
            @click="changeView('dayGridMonth')"
          >
            月视图
          </button>
          <button
            class="btn"
            :class="{ active: currentView === 'timeGridWeek' }"
            @click="changeView('timeGridWeek')"
          >
            周视图
          </button>
          <button
            class="btn"
            :class="{ active: currentView === 'timeGridDay' }"
            @click="changeView('timeGridDay')"
          >
            日视图
          </button>
        </div>
        <button class="btn btn-today" @click="goToToday">
          今天
        </button>
      </div>

      <div class="calendar-container">
        <div v-if="isLoading" class="loading-state">
          <div class="loading-spinner"></div>
          <span>加载中...</span>
        </div>
        <FullCalendar
          v-else
          ref="calendarRef"
          :plugins="calendarPlugins"
          :initial-view="currentView"
          :events="calendarEvents"
          :header-toolbar="false"
          :editable="true"
          :selectable="true"
          :select-mirror="true"
          :day-max-events="true"
          :now-indicator="true"
          :locale="zhCnLocale"
          @date-click="handleDateClick"
          @event-click="handleEventClick"
          @event-drop="handleEventChange"
          @event-resize="handleEventChange"
          @event-mouse-enter="handleEventMouseEnter"
          @event-mouse-leave="handleEventMouseLeave"
          height="100%"
        />
        <div v-if="!isLoading && events.length === 0" class="empty-state">
          <span class="empty-icon">📅</span>
          <p>暂无日程</p>
          <p class="empty-hint">点击日历空白处创建新日程</p>
        </div>
      </div>
    </div>

    <EventModal
      :visible="modalVisible"
      :event="editingEvent"
      :default-start="defaultStart"
      :default-end="defaultEnd"
      :default-all-day="defaultAllDay"
      @save="handleSaveEvent"
      @delete="handleDeleteEvent"
      @close="modalVisible = false"
    />

    <Toast
      :visible="toastVisible"
      :message="toastMessage"
      :type="toastType"
      @close="toastVisible = false"
    />

    <div
      v-if="tooltipVisible"
      class="conflict-tooltip"
      :style="{ left: tooltipX + 'px', top: tooltipY + 'px' }"
    >
      {{ tooltipContent }}
    </div>
  </div>
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  height: 100%;
}

.app-container {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  background: white;
  border-bottom: 1px solid #e5e7eb;
}

.view-buttons {
  display: flex;
  gap: 8px;
}

.btn {
  padding: 8px 16px;
  border: 1px solid #d1d5db;
  background: white;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn:hover {
  background: #f3f4f6;
}

.btn.active {
  background: #3b82f6;
  color: white;
  border-color: #3b82f6;
}

.btn-today {
  background: #f3f4f6;
}

.calendar-container {
  flex: 1;
  padding: 20px;
  overflow: hidden;
  position: relative;
}

.loading-state {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: #6b7280;
  z-index: 10;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e5e7eb;
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.empty-state {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: #6b7280;
  z-index: 10;
  text-align: center;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 8px;
}

.empty-hint {
  font-size: 14px;
  color: #9ca3af;
}

.conflict-event {
  border: 3px solid #ef4444 !important;
  box-shadow: 0 0 8px rgba(239, 68, 68, 0.4);
}

.conflict-tooltip {
  position: fixed;
  background: #fef2f2;
  color: #dc2626;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 9999;
  pointer-events: none;
  border: 1px solid #fecaca;
  white-space: nowrap;
}

.fc {
  background: white;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.fc .fc-toolbar {
  padding: 16px;
  margin-bottom: 0;
}

.fc .fc-toolbar-title {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
}

.fc .fc-button {
  background: #f3f4f6;
  border: none;
  color: #374151;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 14px;
}

.fc .fc-button:hover {
  background: #e5e7eb;
}

.fc .fc-button-primary:not(:disabled).fc-button-active,
.fc .fc-button-primary:not(:disabled):active {
  background: #3b82f6;
}

.fc .fc-daygrid-day {
  cursor: pointer;
}

.fc .fc-daygrid-day:hover {
  background: #f9fafb;
}

.fc .fc-event {
  cursor: pointer;
  border-radius: 4px;
  font-size: 12px;
  padding: 2px 4px;
  transition: transform 0.1s;
}

.fc .fc-event:hover {
  transform: scale(1.02);
}

.fc .fc-timegrid-slot {
  height: 40px !important;
}

.fc .fc-timegrid-axis-cushion {
  font-size: 12px;
}

.fc .fc-col-header-cell-cushion {
  padding: 10px 4px;
  font-weight: 600;
  font-size: 14px;
}

.fc .fc-daygrid-day-number {
  padding: 8px;
  font-size: 14px;
}

.fc .fc-event-title {
  font-weight: 500;
}
</style>
