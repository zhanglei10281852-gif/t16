<template>
  <div class="stats-panel">
    <h3 class="panel-title">今日统计</h3>
    <div class="stat-card total">
      <div class="stat-icon">📦</div>
      <div class="stat-content">
        <div class="stat-value">{{ stats.totalTransport.toFixed(0) }}</div>
        <div class="stat-label">总运输量 (吨)</div>
      </div>
    </div>

    <h4 class="sub-title">装载点效率</h4>
    <div class="loading-stats">
      <div
        v-for="lp in loadingPoints"
        :key="lp.id"
        class="loading-stat-item"
        :class="{ broken: lp.broken }"
      >
        <div class="lp-name">{{ lp.name }}</div>
        <div class="lp-efficiency">
          {{ (stats.loadingEfficiency[lp.id] || 0).toFixed(1) }} 车/时
        </div>
        <div v-if="lp.broken" class="lp-badge">故障</div>
      </div>
    </div>

    <div class="avg-wait">
      <div class="stat-label">车辆平均等待时长</div>
      <div class="stat-value orange">{{ formatTime(stats.avgWaitTime) }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SimulationStats, KeyPoint } from '../types'
import { computed } from 'vue'

interface Props {
  stats: SimulationStats
  keyPoints: KeyPoint[]
}

const props = defineProps<Props>()

const loadingPoints = computed(() => {
  return props.keyPoints.filter(kp => kp.type === 'loading')
})

function formatTime(seconds: number): string {
  if (seconds < 60) {
    return `${seconds.toFixed(0)}秒`
  }
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}分${secs}秒`
}
</script>

<style scoped>
.stats-panel {
  background: rgba(15, 23, 42, 0.95);
  border-radius: 8px;
  padding: 14px;
  border: 1px solid #334155;
}

.panel-title {
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 12px 0;
  padding-bottom: 8px;
  border-bottom: 1px solid #334155;
}

.sub-title {
  color: #94a3b8;
  font-size: 13px;
  font-weight: 500;
  margin: 14px 0 8px 0;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #1e293b;
  border-radius: 6px;
  padding: 12px;
}

.stat-icon {
  font-size: 28px;
}

.stat-content {
  flex: 1;
}

.stat-value {
  color: #fff;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.2;
}

.stat-value.orange {
  color: #f97316;
}

.stat-label {
  color: #94a3b8;
  font-size: 12px;
  margin-top: 2px;
}

.loading-stats {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.loading-stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #1e293b;
  border-radius: 6px;
  padding: 8px 12px;
}

.loading-stat-item.broken {
  opacity: 0.6;
}

.lp-name {
  color: #cbd5e1;
  font-size: 12px;
}

.lp-efficiency {
  color: #22c55e;
  font-weight: 600;
  font-size: 13px;
}

.lp-badge {
  background: #ef4444;
  color: #fff;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 3px;
  margin-left: 8px;
}

.avg-wait {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #334155;
  text-align: center;
}

.avg-wait .stat-label {
  margin-bottom: 4px;
}

.avg-wait .stat-value {
  font-size: 18px;
}
</style>
