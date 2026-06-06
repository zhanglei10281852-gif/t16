<template>
  <div class="control-panel">
    <div class="control-group">
      <button
        class="control-btn play-btn"
        :class="{ paused: isPaused }"
        @click="$emit('togglePause')"
      >
        <span v-if="isPaused">▶ 继续</span>
        <span v-else>⏸ 暂停</span>
      </button>
    </div>

    <div class="control-group">
      <span class="control-label">模拟速度</span>
      <div class="speed-buttons">
        <button
          v-for="s in speedOptions"
          :key="s"
          class="speed-btn"
          :class="{ active: speed === s }"
          @click="$emit('setSpeed', s)"
        >
          {{ s }}x
        </button>
      </div>
    </div>

    <div class="control-group time-display">
      <span class="time-label">模拟时间</span>
      <span class="time-value">{{ formatTime(elapsedTime) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  isPaused: boolean
  speed: number
  elapsedTime: number
}

defineProps<Props>()

defineEmits<{
  (e: 'togglePause'): void
  (e: 'setSpeed', speed: number): void
}>()

const speedOptions = [1, 2, 5, 10]

function formatTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  return `${hours.toString().padStart(2, '0')}:${mins
    .toString()
    .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}
</script>

<style scoped>
.control-panel {
  display: flex;
  align-items: center;
  gap: 20px;
  background: rgba(15, 23, 42, 0.95);
  border-radius: 8px;
  padding: 12px 20px;
  border: 1px solid #334155;
}

.control-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.control-label {
  color: #94a3b8;
  font-size: 13px;
  white-space: nowrap;
}

.control-btn {
  border: none;
  border-radius: 6px;
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.play-btn {
  background: #22c55e;
  color: #fff;
  min-width: 90px;
}

.play-btn:hover {
  background: #16a34a;
}

.play-btn.paused {
  background: #f59e0b;
}

.play-btn.paused:hover {
  background: #d97706;
}

.speed-buttons {
  display: flex;
  gap: 4px;
}

.speed-btn {
  background: #334155;
  color: #cbd5e1;
  border: none;
  border-radius: 4px;
  padding: 6px 12px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.speed-btn:hover {
  background: #475569;
}

.speed-btn.active {
  background: #3b82f6;
  color: #fff;
}

.time-display {
  margin-left: auto;
}

.time-label {
  color: #64748b;
  font-size: 12px;
}

.time-value {
  color: #fff;
  font-size: 18px;
  font-weight: 600;
  font-family: 'Courier New', monospace;
}
</style>
