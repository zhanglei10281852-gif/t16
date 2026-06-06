import { reactive } from "vue";
import type { KeyPoint, Path, Vehicle, SimulationStats } from "../types";
import {
  findPath,
  findShortestQueueLoading,
  findNearestUnloading,
  moveAlongPath,
  distance,
  needsRefuel,
  getGasStation,
  setVehiclePath,
  getLoadingPoints,
} from "./vehicleUtils";

const LOADING_TIME = 30;
const UNLOADING_TIME = 20;
const REFUELING_TIME = 15;

export interface SimulationState {
  vehicles: Vehicle[];
  keyPoints: KeyPoint[];
  paths: Path[];
  speed: number;
  isPaused: boolean;
  elapsedTime: number;
  selectedVehicleId: string | null;
}

export function createSimulation(
  initialVehicles: Vehicle[],
  initialKeyPoints: KeyPoint[],
  initialPaths: Path[],
) {
  const state = reactive<SimulationState>({
    vehicles: initialVehicles.map((v) => ({
      ...v,
      position: { ...v.position },
    })),
    keyPoints: initialKeyPoints.map((kp) => ({
      ...kp,
      position: { ...kp.position },
    })),
    paths: initialPaths.map((p) => ({
      ...p,
      points: p.points.map((pt) => ({ ...pt })),
    })),
    speed: 1,
    isPaused: false,
    elapsedTime: 0,
    selectedVehicleId: null,
  });

  function dispatchEmptyVehicle(vehicle: Vehicle): void {
    if (needsRefuel(vehicle)) {
      goToGasStation(vehicle);
      return;
    }

    const target = findShortestQueueLoading(state.keyPoints, state.vehicles);
    if (!target) {
      vehicle.status = "idle";
      vehicle.currentPath = null;
      vehicle.targetPointId = null;
      return;
    }

    const path =
      findPath(state.paths, getNearestPointId(vehicle), target.id) ||
      findPathToPoint(vehicle.position, target.id);

    if (path) {
      setVehiclePath(vehicle, path);
      vehicle.status = "emptyDriving";
    }
  }

  function getNearestPointId(vehicle: Vehicle): string {
    let nearestId = state.keyPoints[0]?.id || "";
    let minDist = Infinity;

    for (const kp of state.keyPoints) {
      const d = distance(vehicle.position, kp.position);
      if (d < minDist) {
        minDist = d;
        nearestId = kp.id;
      }
    }

    return nearestId;
  }

  function findPathToPoint(
    fromPos: { x: number; y: number },
    toId: string,
  ): Path | null {
    let bestPath: Path | null = null;
    let bestDist = Infinity;

    for (const kp of state.keyPoints) {
      const path = findPath(state.paths, kp.id, toId);
      if (path) {
        const d = distance(fromPos, kp.position);
        if (d < bestDist) {
          bestDist = d;
          bestPath = {
            ...path,
            points: [fromPos, ...path.points],
          };
        }
      }
    }

    return bestPath;
  }

  function goToGasStation(vehicle: Vehicle): void {
    const gasStation = getGasStation(state.keyPoints);
    if (!gasStation) return;

    const path = findPathToPoint(vehicle.position, gasStation.id);
    if (path) {
      setVehiclePath(vehicle, path);
      vehicle.status = "goingToGas";
    }
  }

  function dispatchFullVehicle(vehicle: Vehicle): void {
    const target = findNearestUnloading(vehicle.position, state.keyPoints);
    if (!target) return;

    const path = findPathToPoint(vehicle.position, target.id);
    if (path) {
      setVehiclePath(vehicle, path);
      vehicle.status = "fullDriving";
    }
  }

  function isFirstInQueue(vehicle: Vehicle): boolean {
    if (!vehicle.targetPointId) return false;

    const pointKeyPoints = state.keyPoints.find(
      (kp) => kp.id === vehicle.targetPointId,
    );
    if (!pointKeyPoints) return false;

    if (pointKeyPoints.type === "loading") {
      const waitingVehicles = state.vehicles.filter(
        (v) =>
          v.status === "waitingLoading" &&
          v.targetPointId === vehicle.targetPointId,
      );
      const loadingVehicles = state.vehicles.filter(
        (v) =>
          v.status === "loading" && v.targetPointId === vehicle.targetPointId,
      );
      if (loadingVehicles.length > 0) return false;
      return waitingVehicles[0]?.id === vehicle.id;
    }

    if (pointKeyPoints.type === "unloading") {
      const waitingVehicles = state.vehicles.filter(
        (v) =>
          v.status === "waitingUnloading" &&
          v.targetPointId === vehicle.targetPointId,
      );
      const unloadingVehicles = state.vehicles.filter(
        (v) =>
          v.status === "unloading" && v.targetPointId === vehicle.targetPointId,
      );
      if (unloadingVehicles.length > 0) return false;
      return waitingVehicles[0]?.id === vehicle.id;
    }

    return false;
  }

  function updateVehicle(vehicle: Vehicle, deltaTime: number): void {
    const scaledDelta = deltaTime * state.speed;

    switch (vehicle.status) {
      case "idle":
        dispatchEmptyVehicle(vehicle);
        break;

      case "emptyDriving":
      case "fullDriving":
      case "goingToGas": {
        const reached = moveAlongPath(vehicle, scaledDelta);
        const distKm =
          (0.00001 *
            scaledDelta *
            (vehicle.currentLoad > 0
              ? vehicle.speedFull
              : vehicle.speedEmpty)) /
          3.6;
        const fuelConsum = (vehicle.fuelConsumption / 100) * distKm;
        vehicle.fuel = Math.max(0, vehicle.fuel - fuelConsum);

        if (reached) {
          if (vehicle.status === "emptyDriving") {
            const targetKp = state.keyPoints.find(
              (kp) => kp.id === vehicle.targetPointId,
            );
            if (targetKp?.broken) {
              dispatchEmptyVehicle(vehicle);
            } else {
              vehicle.status = "waitingLoading";
              vehicle.waitStartTime = state.elapsedTime;
            }
          } else if (vehicle.status === "fullDriving") {
            vehicle.status = "waitingUnloading";
            vehicle.waitStartTime = state.elapsedTime;
          } else if (vehicle.status === "goingToGas") {
            vehicle.status = "refueling";
            vehicle.statusTimer = 0;
          }
        }
        break;
      }

      case "waitingLoading": {
        const targetKp = state.keyPoints.find(
          (kp) => kp.id === vehicle.targetPointId,
        );
        if (targetKp?.broken) {
          dispatchEmptyVehicle(vehicle);
          break;
        }

        if (isFirstInQueue(vehicle)) {
          vehicle.status = "loading";
          vehicle.statusTimer = 0;
          vehicle.totalWaitTime += state.elapsedTime - vehicle.waitStartTime;
        }
        break;
      }

      case "loading": {
        vehicle.statusTimer += scaledDelta;
        if (vehicle.statusTimer >= LOADING_TIME) {
          vehicle.currentLoad = vehicle.loadCapacity;
          vehicle.todayLoads++;
          dispatchFullVehicle(vehicle);
        }
        break;
      }

      case "waitingUnloading": {
        if (isFirstInQueue(vehicle)) {
          vehicle.status = "unloading";
          vehicle.statusTimer = 0;
          vehicle.totalWaitTime += state.elapsedTime - vehicle.waitStartTime;
        }
        break;
      }

      case "unloading": {
        vehicle.statusTimer += scaledDelta;
        if (vehicle.statusTimer >= UNLOADING_TIME) {
          vehicle.currentLoad = 0;
          vehicle.todayTrips++;
          dispatchEmptyVehicle(vehicle);
        }
        break;
      }

      case "refueling": {
        vehicle.statusTimer += scaledDelta;
        const fuelPerSecond = vehicle.maxFuel / REFUELING_TIME;
        vehicle.fuel = Math.min(
          vehicle.maxFuel,
          vehicle.fuel + fuelPerSecond * scaledDelta,
        );

        if (
          vehicle.fuel >= vehicle.maxFuel ||
          vehicle.statusTimer >= REFUELING_TIME
        ) {
          vehicle.fuel = vehicle.maxFuel;
          dispatchEmptyVehicle(vehicle);
        }
        break;
      }
    }
  }

  function tick(deltaTime: number): void {
    if (state.isPaused) return;

    state.elapsedTime += deltaTime * state.speed;

    for (const vehicle of state.vehicles) {
      updateVehicle(vehicle, deltaTime);
    }
  }

  function togglePause(): void {
    state.isPaused = !state.isPaused;
  }

  function setSpeed(speed: number): void {
    state.speed = speed;
  }

  function toggleLoadingBroken(pointId: string): void {
    const kp = state.keyPoints.find((k) => k.id === pointId);
    if (kp && kp.type === "loading") {
      kp.broken = !kp.broken;

      if (kp.broken) {
        for (const v of state.vehicles) {
          if (
            v.targetPointId === pointId &&
            (v.status === "waitingLoading" || v.status === "emptyDriving")
          ) {
            dispatchEmptyVehicle(v);
          }
        }
      }
    }
  }

  function selectVehicle(vehicleId: string | null): void {
    state.selectedVehicleId = vehicleId;
  }

  function getStats(): SimulationStats {
    let totalTransport = 0;
    for (const v of state.vehicles) {
      totalTransport += v.todayTrips * v.loadCapacity;
    }

    const loadingEfficiency: Record<string, number> = {};
    const loadingPoints = getLoadingPoints(state.keyPoints);
    const hours = state.elapsedTime / 3600;

    for (const lp of loadingPoints) {
      const loadsAtPoint = state.vehicles.reduce((sum, v) => {
        return sum + v.todayLoads;
      }, 0);
      loadingEfficiency[lp.id] =
        hours > 0 ? loadsAtPoint / loadingPoints.length / hours : 0;
    }

    let totalWaitTime = 0;
    let waitCount = 0;
    for (const v of state.vehicles) {
      if (v.totalWaitTime > 0) {
        totalWaitTime += v.totalWaitTime;
        waitCount++;
      }
    }

    const avgWaitTime = waitCount > 0 ? totalWaitTime / waitCount : 0;

    return {
      totalTransport,
      loadingEfficiency,
      avgWaitTime,
    };
  }

  function initializeVehicles(): void {
    for (const v of state.vehicles) {
      dispatchEmptyVehicle(v);
    }
  }

  return {
    state,
    tick,
    togglePause,
    setSpeed,
    toggleLoadingBroken,
    selectVehicle,
    getStats,
    initializeVehicles,
  };
}

export type Simulation = ReturnType<typeof createSimulation>;
