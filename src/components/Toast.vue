<script setup lang="ts">
import { ref, watch } from 'vue';

interface Props {
  visible: boolean;
  message: string;
  type?: 'success' | 'error' | 'warning';
}

const props = withDefaults(defineProps<Props>(), {
  type: 'success'
});

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const show = ref(props.visible);

watch(() => props.visible, (newVal) => {
  show.value = newVal;
  if (newVal) {
    setTimeout(() => {
      emit('close');
    }, 2000);
  }
});
</script>

<template>
  <Transition name="toast">
    <div v-if="show" class="toast-container" :class="type">
      <span class="toast-icon">
        <span v-if="type === 'success'">✓</span>
        <span v-else-if="type === 'error'">✕</span>
        <span v-else-if="type === 'warning'">!</span>
      </span>
      <span class="toast-message">{{ message }}</span>
    </div>
  </Transition>
</template>

<style scoped>
.toast-container {
  position: fixed;
  top: 24px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  z-index: 9999;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.toast-container.success {
  background: #10b981;
  color: white;
}

.toast-container.error {
  background: #ef4444;
  color: white;
}

.toast-container.warning {
  background: #f59e0b;
  color: white;
}

.toast-icon {
  font-size: 16px;
  font-weight: bold;
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(-20px);
}

.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-20px);
}
</style>
