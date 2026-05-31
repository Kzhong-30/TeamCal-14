<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import type { CalendarEvent, CalendarEventInput, RepeatActionType } from '../types';

interface Props {
  visible: boolean;
  event?: CalendarEvent | null;
  defaultStart?: Date | string;
  defaultEnd?: Date | string;
  defaultAllDay?: boolean;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'save', event: CalendarEventInput, repeatAction?: RepeatActionType): void;
  (e: 'delete', id: string, repeatAction?: RepeatActionType): void;
  (e: 'close'): void;
}>();

const form = ref<CalendarEventInput>({
  title: '',
  start: '',
  end: '',
  allDay: false,
  location: '',
  description: '',
  repeatRule: 'none',
  participants: '',
  creator: ''
});

const repeatAction = ref<RepeatActionType>('single');
const showRepeatOptions = ref(false);

const isEdit = computed(() => !!props.event);
const isPartOfSeries = computed(() => !!props.event?.seriesId);

watch(() => props.visible, (newVal) => {
  if (newVal) {
    showRepeatOptions.value = false;
    repeatAction.value = 'single';
    
    if (props.event) {
      const startDate = new Date(props.event.start);
      let endDate = new Date(props.event.end);
      
      if (props.event.allDay) {
        try {
          endDate = new Date(endDate.getTime() - 24 * 60 * 60 * 1000);
        } catch (error) {
          console.error('Error adjusting end date:', error);
        }
      }
      
      form.value = {
        title: props.event.title,
        start: formatDateTimeLocal(startDate, props.event.allDay),
        end: formatDateTimeLocal(endDate, props.event.allDay),
        allDay: props.event.allDay || false,
        location: props.event.location || '',
        description: props.event.description || '',
        repeatRule: props.event.repeatRule || 'none',
        participants: props.event.participants || '',
        creator: props.event.creator || ''
      };
    } else {
      const start = props.defaultStart ? new Date(props.defaultStart) : new Date();
      const end = props.defaultEnd ? new Date(props.defaultEnd) : new Date(start.getTime() + 3600000);
      form.value = {
        title: '',
        start: formatDateTimeLocal(start, props.defaultAllDay),
        end: formatDateTimeLocal(end, props.defaultAllDay),
        allDay: props.defaultAllDay || false,
        location: '',
        description: '',
        repeatRule: 'none',
        participants: '',
        creator: ''
      };
    }
  }
});

function formatDateTimeLocal(date: Date, isAllDay: boolean = false): string {
  try {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    if (isAllDay) {
      return `${year}-${month}-${day}`;
    }
    
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  } catch (error) {
    console.error('Error formatting date:', error);
    return '';
  }
}

function handleSave() {
  if (!form.value.title) {
    alert('请输入标题');
    return;
  }
  if (!form.value.creator) {
    alert('请输入创建者');
    return;
  }
  if (!form.value.start || !form.value.end) {
    alert('请选择开始时间和结束时间');
    return;
  }
  
  try {
    const start = new Date(form.value.start);
    const end = new Date(form.value.end);
    
    if (form.value.allDay) {
      if (start.getTime() > end.getTime()) {
        alert('开始日期不能晚于结束日期');
        return;
      }
    } else {
      if (start.getTime() >= end.getTime()) {
        alert('开始时间必须早于结束时间');
        return;
      }
    }
  } catch (error) {
    console.error('Error validating dates:', error);
    alert('日期格式错误，请重新选择');
    return;
  }
  
  if (isPartOfSeries.value && !showRepeatOptions.value) {
    showRepeatOptions.value = true;
    return;
  }
  
  emit('save', form.value, isPartOfSeries.value ? repeatAction.value : undefined);
}

function handleDelete() {
  if (props.event && confirm('确定要删除这个日程吗？')) {
    if (isPartOfSeries.value && !showRepeatOptions.value) {
      showRepeatOptions.value = true;
      return;
    }
    emit('delete', props.event.id, isPartOfSeries.value ? repeatAction.value : undefined);
  }
}

const modalRef = ref<HTMLDivElement>();

function handleBackdropClick(e: MouseEvent) {
  if (e.target === modalRef.value) {
    emit('close');
  }
}
</script>

<template>
  <div
    v-if="visible"
    ref="modalRef"
    class="modal-overlay"
    @click="handleBackdropClick"
  >
    <div class="modal-content">
      <div class="modal-header">
        <h3>{{ isEdit ? '编辑日程' : '创建日程' }}</h3>
        <button class="close-btn" @click="$emit('close')">&times;</button>
      </div>
      
      <div class="modal-body">
        <div v-if="showRepeatOptions" class="repeat-options-notice">
          <div class="notice-icon">🔄</div>
          <div class="notice-content">
            <p>此日程属于重复系列，您要如何操作？</p>
            <div class="repeat-options">
              <label class="radio-label">
                <input v-model="repeatAction" type="radio" value="single" />
                <span>仅本次</span>
              </label>
              <label class="radio-label">
                <input v-model="repeatAction" type="radio" value="all" />
                <span>全部系列</span>
              </label>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label>标题 *</label>
          <input v-model="form.title" type="text" placeholder="输入日程标题" />
        </div>

        <div class="form-group">
          <label class="checkbox-label">
            <input v-model="form.allDay" type="checkbox" />
            全天
          </label>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>开始时间 *</label>
            <input
              v-model="form.start"
              :type="form.allDay ? 'date' : 'datetime-local'"
            />
          </div>
          <div class="form-group">
            <label>结束时间 *</label>
            <input
              v-model="form.end"
              :type="form.allDay ? 'date' : 'datetime-local'"
            />
          </div>
        </div>

        <div class="form-group">
          <label>地点</label>
          <input v-model="form.location" type="text" placeholder="输入地点" />
        </div>

        <div class="form-group">
          <label>描述</label>
          <textarea v-model="form.description" rows="3" placeholder="输入描述"></textarea>
        </div>

        <div class="form-group">
          <label>重复规则</label>
          <select v-model="form.repeatRule">
            <option value="none">不重复</option>
            <option value="daily">每天</option>
            <option value="weekly">每周</option>
            <option value="monthly">每月</option>
            <option value="yearly">每年</option>
          </select>
        </div>

        <div class="form-group">
          <label>参与人</label>
          <input v-model="form.participants" type="text" placeholder="输入参与人，用逗号分隔" />
        </div>

        <div class="form-group">
          <label>创建者 *</label>
          <input v-model="form.creator" type="text" placeholder="输入创建者姓名" />
        </div>
      </div>

      <div class="modal-footer">
        <div class="footer-left">
          <button v-if="isEdit" class="btn btn-danger" @click="handleDelete">
            {{ showRepeatOptions ? '确定删除' : '删除' }}
          </button>
        </div>
        <div class="footer-right">
          <button v-if="showRepeatOptions" class="btn btn-secondary" @click="showRepeatOptions = false">
            返回
          </button>
          <button class="btn btn-secondary" @click="$emit('close')">
            取消
          </button>
          <button class="btn btn-primary" @click="handleSave">
            {{ isEdit ? (showRepeatOptions ? '确定保存' : '保存') : '创建' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 12px;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid #e5e7eb;
}

.modal-header h3 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1f2937;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #6b7280;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  transition: background 0.2s;
}

.close-btn:hover {
  background: #f3f4f6;
}

.modal-body {
  padding: 24px;
}

.repeat-options-notice {
  display: flex;
  gap: 12px;
  padding: 16px;
  background: #fef3c7;
  border-radius: 8px;
  margin-bottom: 20px;
  border: 1px solid #fde68a;
}

.notice-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.notice-content p {
  margin: 0 0 12px 0;
  color: #92400e;
  font-weight: 500;
}

.repeat-options {
  display: flex;
  gap: 20px;
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  color: #78350f;
}

.radio-label input {
  cursor: pointer;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  font-weight: 500;
  color: #374151;
  font-size: 14px;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.2s, box-shadow 0.2s;
  box-sizing: border-box;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.checkbox-label input {
  width: auto;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-top: 1px solid #e5e7eb;
}

.footer-left,
.footer-right {
  display: flex;
  gap: 12px;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-primary {
  background: #3b82f6;
  color: white;
}

.btn-primary:hover {
  background: #2563eb;
}

.btn-secondary {
  background: #f3f4f6;
  color: #374151;
}

.btn-secondary:hover {
  background: #e5e7eb;
}

.btn-danger {
  background: #ef4444;
  color: white;
}

.btn-danger:hover {
  background: #dc2626;
}
</style>
