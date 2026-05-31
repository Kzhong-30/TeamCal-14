<script setup lang="ts">
import { computed } from 'vue';
import type { CalendarEvent } from '../types';

interface Props {
  events: CalendarEvent[];
  creatorFilter: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:creatorFilter', value: string): void;
  (e: 'selectEvent', event: CalendarEvent): void;
}>();

const creators = computed(() => {
  const set = new Set<string>();
  props.events.forEach(e => {
    if (e.creator) {
      set.add(e.creator);
    }
  });
  return Array.from(set).sort();
});

const filteredEvents = computed(() => {
  const now = new Date();
  const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  
  let filtered = props.events.filter(e => {
    const start = new Date(e.start);
    return start >= now && start <= sevenDaysLater;
  });

  if (props.creatorFilter) {
    filtered = filtered.filter(e => e.creator === props.creatorFilter);
  }

  return filtered.sort((a, b) => 
    new Date(a.start).getTime() - new Date(b.start).getTime()
  );
});

function formatEventDate(date: Date | string): string {
  const d = new Date(date);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const isToday = d.toDateString() === today.toDateString();
  const isTomorrow = d.toDateString() === tomorrow.toDateString();

  if (isToday) {
    return `今天 ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  } else if (isTomorrow) {
    return `明天 ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  } else {
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return `${d.getMonth() + 1}月${d.getDate()}日 ${weekDays[d.getDay()]} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  }
}
</script>

<template>
  <div class="sidebar">
    <div class="sidebar-section">
      <h3>日程筛选</h3>
      <div class="filter-group">
        <label>按创建者</label>
        <select
          :value="creatorFilter"
          @change="$emit('update:creatorFilter', ($event.target as HTMLSelectElement).value)"
        >
          <option value="">全部</option>
          <option v-for="creator in creators" :key="creator" :value="creator">
            {{ creator }}
          </option>
        </select>
      </div>
    </div>

    <div class="sidebar-section">
      <h3>即将到来 (7天内)</h3>
      <div class="events-list">
        <div v-if="filteredEvents.length === 0" class="empty-state">
          没有即将到来的日程
        </div>
        <div
          v-for="event in filteredEvents"
          :key="event.id"
          class="event-item"
          @click="$emit('selectEvent', event)"
        >
          <div
            class="event-color-dot"
            :style="{ backgroundColor: event.backgroundColor || '#3788d8' }"
          ></div>
          <div class="event-info">
            <div class="event-title">{{ event.title }}</div>
            <div class="event-time">
              <span v-if="event.allDay" class="all-day-badge">全天</span>
              {{ formatEventDate(event.start) }}
            </div>
            <div v-if="event.location" class="event-location">
              📍 {{ event.location }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sidebar {
  width: 300px;
  background: #f9fafb;
  border-right: 1px solid #e5e7eb;
  height: 100%;
  overflow-y: auto;
  flex-shrink: 0;
}

.sidebar-section {
  padding: 20px;
  border-bottom: 1px solid #e5e7eb;
}

.sidebar-section h3 {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-group label {
  font-size: 14px;
  font-weight: 500;
  color: #374151;
}

.filter-group select {
  padding: 10px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
  background: white;
  cursor: pointer;
}

.events-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.empty-state {
  text-align: center;
  padding: 20px;
  color: #6b7280;
  font-size: 14px;
}

.event-item {
  display: flex;
  gap: 12px;
  padding: 12px;
  background: white;
  border-radius: 8px;
  cursor: pointer;
  transition: box-shadow 0.2s, transform 0.2s;
  border: 1px solid #e5e7eb;
}

.event-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-1px);
}

.event-color-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  margin-top: 6px;
  flex-shrink: 0;
}

.event-info {
  flex: 1;
  min-width: 0;
}

.event-title {
  font-weight: 500;
  color: #1f2937;
  margin-bottom: 4px;
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.event-time {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 2px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.all-day-badge {
  background: #dbeafe;
  color: #1e40af;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
}

.event-location {
  font-size: 12px;
  color: #6b7280;
}
</style>
