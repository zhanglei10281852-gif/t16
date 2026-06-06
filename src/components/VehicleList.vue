<template>
  <div class="vehicle-list">
    <h3 class="panel-title">车辆状态</h3>
    <div class="vehicle-items">
      <div
        v-for="vehicle in vehicles"
        :key="vehicle.id"
        class="vehicle-item"
        :class="{ selected: vehicle.id === selectedVehicleId }"
        @click="$emit('selectVehicle', vehicle.id)"
      >
        <div class="vehicle-header">
          <span class="vehicle-number" :style="{ color: getStatusColor(vehicle.status) }">
            #{{ vehicle.number }}
          </span>
          <span class="vehicle-status">{{ getStatusText(vehicle.status) }}</span>
        </div>
        <div class="vehicle-info">
          <div class="fuel-bar">
            <div
              class="fuel-level"
              :class="{ low: vehicle.fuel / vehicle.maxFuel < 0.3 }"
              :style="{ width: `${(vehicle.fuel / vehicle.maxFuel) * 100}%` }"
            ></div>
          </div>
          <span class="fuel-text">{{ vehicle.fuel.toFixed(0) }}%</span>
        </div>
        <div class="vehicle-stats">
          <span class="stat-item">趟次: {{ vehicle.todayTrips }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Vehicle } from '../types'
import { getSimpleStatusColor, getStatusText } from '../utils/vehicleUtils'

interface Props {
  vehicles: Vehicle[]
  selectedVehicleId: string | null
}

defineProps<Props>()

defineEmits<{
  (e: 'selectVehicle', id: string): void
}>()

function getStatusColor(status: Vehicle['status']): string {
  return getSimpleStatusColor(status)
}
</script>

<style scoped>
.vehicle-list {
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

.vehicle-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 420px;
  overflow-y: auto;
}

.vehicle-items::-webkit-scrollbar {
  width: 6px;
}

.vehicle-items::-webkit-scrollbar-track {
  background: #1e293b;
  border-radius: 3px;
}

.vehicle-items::-webkit-scrollbar-thumb {
  background: #475569;
  border-radius: 3px;
}

.vehicle-item {
  background: #1e293b;
  border-radius: 6px;
  padding: 10px 12px;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.2s;
}

.vehicle-item:hover {
  background: #334155;
}

.vehicle-item.selected {
  border-color: #fbbf24;
  background: rgba(251, 191, 36, 0.1);
}

.vehicle-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.vehicle-number {
  font-weight: 700;
  font-size: 14px;
}

.vehicle-status {
  color: #94a3b8;
  font-size: 12px;
}

.vehicle-info {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.fuel-bar {
  flex: 1;
  height: 6px;
  background: #0f172a;
  border-radius: 3px;
  overflow: hidden;
}

.fuel-level {
  height: 100%;
  background: #22c55e;
  transition: width 0.3s;
  border-radius: 3px;
}

.fuel-level.low {
  background: #ef4444;
}

.fuel-text {
  color: #94a3b8;
  font-size: 11px;
  min-width: 36px;
  text-align: right;
}

.vehicle-stats {
  display: flex;
  justify-content: flex-end;
}

.stat-item {
  color: #64748b;
  font-size: 11px;
}
</style>
