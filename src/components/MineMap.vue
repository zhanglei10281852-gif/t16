<template>
  <div class="mine-map-container" ref="containerRef">
    <canvas
      ref="canvasRef"
      :width="canvasWidth"
      :height="canvasHeight"
      @click="handleCanvasClick"
      @mousemove="handleMouseMove"
    ></canvas>
    <div v-if="hoveredPoint" class="point-tooltip" :style="tooltipStyle">
      {{ hoveredPoint.name }}
      <span v-if="hoveredPoint.type === 'loading'">
        ({{ hoveredPoint.broken ? '故障' : '正常' }})
      </span>
    </div>
    <div v-if="selectedVehicle" class="vehicle-detail-popup">
      <div class="popup-header">
        <span>车辆 #{{ selectedVehicle.number }} 详情</span>
        <button class="close-btn" @click="$emit('closeVehicle')">×</button>
      </div>
      <div class="popup-body">
        <div class="detail-row">
          <span class="label">状态：</span>
          <span class="value">{{ getStatusText(selectedVehicle.status) }}</span>
        </div>
        <div class="detail-row">
          <span class="label">油量：</span>
          <span class="value">{{ selectedVehicle.fuel.toFixed(1) }} / {{ selectedVehicle.maxFuel }} 升</span>
        </div>
        <div class="detail-row">
          <span class="label">载重：</span>
          <span class="value">{{ selectedVehicle.currentLoad }} / {{ selectedVehicle.loadCapacity }} 吨</span>
        </div>
        <div class="detail-row">
          <span class="label">今日趟次：</span>
          <span class="value">{{ selectedVehicle.todayTrips }} 趟</span>
        </div>
        <div class="detail-row">
          <span class="label">累计等待：</span>
          <span class="value">{{ formatTime(selectedVehicle.totalWaitTime) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import type { KeyPoint, Vehicle, MinePitLayer, Path } from '../types'
import { getSimpleStatusColor, getStatusText, distance } from '../utils/vehicleUtils'

interface Props {
  pitLayers: MinePitLayer[]
  keyPoints: KeyPoint[]
  paths: Path[]
  vehicles: Vehicle[]
  selectedVehicleId: string | null
  canvasWidth?: number
  canvasHeight?: number
}

const props = withDefaults(defineProps<Props>(), {
  canvasWidth: 1200,
  canvasHeight: 800
})

const emit = defineEmits<{
  (e: 'selectVehicle', id: string | null): void
  (e: 'toggleLoadingBroken', id: string): void
  (e: 'closeVehicle'): void
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const containerRef = ref<HTMLDivElement | null>(null)
const hoveredPoint = ref<KeyPoint | null>(null)
const hoveredVehicle = ref<Vehicle | null>(null)
const mousePos = ref({ x: 0, y: 0 })
let animationId: number | null = null

const selectedVehicle = computed(() => {
  return props.vehicles.find(v => v.id === props.selectedVehicleId) || null
})

const tooltipStyle = computed(() => {
  return {
    left: `${mousePos.value.x + 15}px`,
    top: `${mousePos.value.y + 15}px`
  }
})

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}分${secs}秒`
}

function drawPitLayers(ctx: CanvasRenderingContext2D) {
  for (let i = props.pitLayers.length - 1; i >= 0; i--) {
    const layer = props.pitLayers[i]
    if (!layer || layer.points.length < 3) continue

    ctx.beginPath()
    ctx.moveTo(layer.points[0].x, layer.points[0].y)
    for (let j = 1; j < layer.points.length; j++) {
      ctx.lineTo(layer.points[j].x, layer.points[j].y)
    }
    ctx.closePath()
    ctx.fillStyle = layer.color
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)'
    ctx.lineWidth = 1
    ctx.stroke()
  }
}

function drawPaths(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'
  ctx.lineWidth = 2
  ctx.setLineDash([8, 6])

  for (const path of props.paths) {
    if (path.points.length < 2) continue

    ctx.beginPath()
    ctx.moveTo(path.points[0].x, path.points[0].y)
    for (let i = 1; i < path.points.length; i++) {
      ctx.lineTo(path.points[i].x, path.points[i].y)
    }
    ctx.stroke()
  }

  ctx.setLineDash([])
}

function drawKeyPoint(ctx: CanvasRenderingContext2D, kp: KeyPoint) {
  const { x, y } = kp.position
  const size = 24

  ctx.save()

  if (kp.type === 'loading') {
    ctx.fillStyle = kp.broken ? '#ef4444' : '#22c55e'
    ctx.beginPath()
    ctx.moveTo(x, y - size / 2)
    ctx.lineTo(x + size / 2, y + size / 2)
    ctx.lineTo(x - size / 2, y + size / 2)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#fff'
    ctx.font = 'bold 11px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('挖', x, y + 2)

    if (kp.broken) {
      ctx.strokeStyle = '#ef4444'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(x, y, size * 0.8, 0, Math.PI * 2)
      ctx.stroke()
    }
  } else if (kp.type === 'unloading') {
    ctx.fillStyle = '#a855f7'
    ctx.fillRect(x - size / 2, y - size / 2, size, size)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 11px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('卸', x, y)
  } else if (kp.type === 'gasStation') {
    ctx.fillStyle = '#eab308'
    ctx.beginPath()
    ctx.arc(x, y, size / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 12px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('⛽', x, y)
  }

  ctx.fillStyle = '#fff'
  ctx.font = '11px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillText(kp.name, x, y + size / 2 + 4)

  ctx.restore()
}

function drawVehicle(ctx: CanvasRenderingContext2D, vehicle: Vehicle, isSelected: boolean) {
  const { x, y } = vehicle.position
  const width = 32
  const height = 18
  const color = getSimpleStatusColor(vehicle.status)

  ctx.save()

  ctx.fillStyle = color
  ctx.fillRect(x - width / 2, y - height / 2, width, height)

  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 1.5
  ctx.strokeRect(x - width / 2, y - height / 2, width, height)

  if (isSelected) {
    ctx.strokeStyle = '#fbbf24'
    ctx.lineWidth = 3
    ctx.strokeRect(x - width / 2 - 3, y - height / 2 - 3, width + 6, height + 6)
  }

  ctx.fillStyle = '#fff'
  ctx.font = 'bold 10px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`#${vehicle.number}`, x, y)

  const fuelRatio = vehicle.fuel / vehicle.maxFuel
  const fuelBarWidth = width - 4
  const fuelBarHeight = 3
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
  ctx.fillRect(x - fuelBarWidth / 2, y - height / 2 - 6, fuelBarWidth, fuelBarHeight)
  ctx.fillStyle = fuelRatio > 0.3 ? '#22c55e' : '#ef4444'
  ctx.fillRect(x - fuelBarWidth / 2, y - height / 2 - 6, fuelBarWidth * fuelRatio, fuelBarHeight)

  ctx.restore()
}

function draw() {
  const canvas = canvasRef.value
  if (!canvas) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(0, 0, props.canvasWidth, props.canvasHeight)

  drawPitLayers(ctx)
  drawPaths(ctx)

  for (const kp of props.keyPoints) {
    drawKeyPoint(ctx, kp)
  }

  for (const vehicle of props.vehicles) {
    const isSelected = vehicle.id === props.selectedVehicleId
    drawVehicle(ctx, vehicle, isSelected)
  }

  animationId = requestAnimationFrame(draw)
}

function getMousePosition(event: MouseEvent): { x: number; y: number } {
  const canvas = canvasRef.value
  if (!canvas) return { x: 0, y: 0 }

  const rect = canvas.getBoundingClientRect()
  const scaleX = canvas.width / rect.width
  const scaleY = canvas.height / rect.height

  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY
  }
}

function handleMouseMove(event: MouseEvent) {
  const pos = getMousePosition(event)
  mousePos.value = { x: event.offsetX, y: event.offsetY }

  hoveredPoint.value = null
  hoveredVehicle.value = null

  for (const kp of props.keyPoints) {
    if (distance(pos, kp.position) < 25) {
      hoveredPoint.value = kp
      return
    }
  }

  for (const v of props.vehicles) {
    if (
      pos.x >= v.position.x - 16 &&
      pos.x <= v.position.x + 16 &&
      pos.y >= v.position.y - 9 &&
      pos.y <= v.position.y + 9
    ) {
      hoveredVehicle.value = v
      return
    }
  }
}

function handleCanvasClick(event: MouseEvent) {
  const pos = getMousePosition(event)

  for (const kp of props.keyPoints) {
    if (distance(pos, kp.position) < 25) {
      if (kp.type === 'loading') {
        emit('toggleLoadingBroken', kp.id)
      }
      return
    }
  }

  for (const v of props.vehicles) {
    if (
      pos.x >= v.position.x - 16 &&
      pos.x <= v.position.x + 16 &&
      pos.y >= v.position.y - 9 &&
      pos.y <= v.position.y + 9
    ) {
      emit('selectVehicle', v.id)
      return
    }
  }

  emit('selectVehicle', null)
}

onMounted(() => {
  draw()
})

onUnmounted(() => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
})
</script>

<style scoped>
.mine-map-container {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  background: #1a1a2e;
  border-radius: 8px;
  overflow: hidden;
}

canvas {
  display: block;
  cursor: pointer;
  max-width: 100%;
  height: auto;
}

.point-tooltip {
  position: absolute;
  background: rgba(0, 0, 0, 0.85);
  color: #fff;
  padding: 6px 10px;
  border-radius: 4px;
  font-size: 12px;
  pointer-events: none;
  z-index: 10;
  white-space: nowrap;
}

.vehicle-detail-popup {
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(15, 23, 42, 0.95);
  border: 1px solid #334155;
  border-radius: 8px;
  width: 240px;
  z-index: 20;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-bottom: 1px solid #334155;
  color: #fff;
  font-weight: 600;
  font-size: 14px;
}

.close-btn {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 20px;
  cursor: pointer;
  padding: 0;
  line-height: 1;
}

.close-btn:hover {
  color: #fff;
}

.popup-body {
  padding: 12px 14px;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 13px;
}

.detail-row:last-child {
  margin-bottom: 0;
}

.detail-row .label {
  color: #94a3b8;
}

.detail-row .value {
  color: #fff;
  font-weight: 500;
}
</style>
