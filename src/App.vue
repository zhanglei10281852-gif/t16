<template>
  <div class="app">
    <header class="app-header">
      <h1 class="app-title">🏔️ 露天矿山无人驾驶调度仿真系统</h1>
    </header>

    <div class="main-content">
      <div class="map-section">
        <ControlPanel
          :is-paused="simulation.state.isPaused"
          :speed="simulation.state.speed"
          :elapsed-time="simulation.state.elapsedTime"
          @toggle-pause="simulation.togglePause()"
          @set-speed="simulation.setSpeed($event)"
        />
        <div class="map-wrapper">
          <MineMap
            :pit-layers="pitLayers"
            :key-points="simulation.state.keyPoints"
            :paths="simulation.state.paths"
            :vehicles="simulation.state.vehicles"
            :selected-vehicle-id="simulation.state.selectedVehicleId"
            @select-vehicle="simulation.selectVehicle($event)"
            @toggle-loading-broken="simulation.toggleLoadingBroken($event)"
            @close-vehicle="simulation.selectVehicle(null)"
          />
        </div>
        <div class="legend-bar">
          <div class="legend-item">
            <span class="legend-color blue"></span>
            <span class="legend-label">空车</span>
          </div>
          <div class="legend-item">
            <span class="legend-color orange"></span>
            <span class="legend-label">重车</span>
          </div>
          <div class="legend-item">
            <span class="legend-color yellow"></span>
            <span class="legend-label">加油</span>
          </div>
          <div class="legend-item">
            <span class="legend-icon">▲</span>
            <span class="legend-label">装载点</span>
          </div>
          <div class="legend-item">
            <span class="legend-icon purple">■</span>
            <span class="legend-label">卸载点</span>
          </div>
          <div class="legend-item">
            <span class="legend-icon">⛽</span>
            <span class="legend-label">加油站</span>
          </div>
        </div>
      </div>

      <aside class="side-panel">
        <VehicleList
          :vehicles="simulation.state.vehicles"
          :selected-vehicle-id="simulation.state.selectedVehicleId"
          @select-vehicle="simulation.selectVehicle($event)"
        />
        <StatsPanel
          :stats="stats"
          :key-points="simulation.state.keyPoints"
        />
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, computed } from 'vue'
import MineMap from './components/MineMap.vue'
import VehicleList from './components/VehicleList.vue'
import StatsPanel from './components/StatsPanel.vue'
import ControlPanel from './components/ControlPanel.vue'
import {
  generateMinePitLayers,
  generateKeyPoints,
  generatePaths,
  generateVehicles
} from './data/mockData'
import { createSimulation } from './utils/simulation'

const pitLayers = generateMinePitLayers()
const keyPoints = generateKeyPoints()
const paths = generatePaths(keyPoints)
const vehicles = generateVehicles()

const simulation = createSimulation(vehicles, keyPoints, paths)

const stats = computed(() => simulation.getStats())

let lastTime = 0
let animationId: number | null = null

function gameLoop(timestamp: number) {
  if (lastTime === 0) {
    lastTime = timestamp
  }

  const deltaTime = Math.min((timestamp - lastTime) / 1000, 0.1)
  lastTime = timestamp

  simulation.tick(deltaTime)

  animationId = requestAnimationFrame(gameLoop)
}

onMounted(() => {
  simulation.initializeVehicles()
  animationId = requestAnimationFrame(gameLoop)
})

onUnmounted(() => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background: #0f172a;
  color: #fff;
  min-height: 100vh;
}

#app {
  width: 100%;
  min-height: 100vh;
}
</style>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

.app-header {
  background: linear-gradient(90deg, #1e293b 0%, #334155 100%);
  padding: 14px 24px;
  border-bottom: 1px solid #475569;
  flex-shrink: 0;
}

.app-title {
  font-size: 20px;
  font-weight: 700;
  color: #f1f5f9;
}

.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
  padding: 16px;
  gap: 16px;
}

.map-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.map-wrapper {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  background: #1a1a2e;
  border-radius: 8px;
  border: 1px solid #334155;
}

.legend-bar {
  display: flex;
  justify-content: center;
  gap: 24px;
  padding: 10px 16px;
  background: rgba(15, 23, 42, 0.95);
  border-radius: 8px;
  border: 1px solid #334155;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.legend-color {
  display: inline-block;
  width: 16px;
  height: 10px;
  border-radius: 2px;
}

.legend-color.blue {
  background: #3b82f6;
}

.legend-color.orange {
  background: #f97316;
}

.legend-color.yellow {
  background: #eab308;
}

.legend-icon {
  font-size: 14px;
  color: #22c55e;
}

.legend-icon.purple {
  color: #a855f7;
  font-size: 12px;
}

.legend-label {
  color: #94a3b8;
  font-size: 12px;
}

.side-panel {
  width: 280px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex-shrink: 0;
  overflow-y: auto;
}
</style>
