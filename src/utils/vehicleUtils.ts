import type { Point, KeyPoint, Path, Vehicle, VehicleStatus } from "../types";

export function distance(a: Point, b: Point): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

export function findPath(
  paths: Path[],
  fromId: string,
  toId: string,
): Path | undefined {
  return paths.find((p) => p.fromId === fromId && p.toId === toId);
}

export function getLoadingPoints(keyPoints: KeyPoint[]): KeyPoint[] {
  return keyPoints.filter((kp) => kp.type === "loading");
}

export function getUnloadingPoints(keyPoints: KeyPoint[]): KeyPoint[] {
  return keyPoints.filter((kp) => kp.type === "unloading");
}

export function getGasStation(keyPoints: KeyPoint[]): KeyPoint | undefined {
  return keyPoints.find((kp) => kp.type === "gasStation");
}

export function countVehiclesAtLoadingPoint(
  vehicles: Vehicle[],
  loadingPointId: string,
): number {
  return vehicles.filter(
    (v) =>
      (v.status === "waitingLoading" || v.status === "loading") &&
      v.targetPointId === loadingPointId,
  ).length;
}

export function findShortestQueueLoading(
  keyPoints: KeyPoint[],
  vehicles: Vehicle[],
): KeyPoint | null {
  const loadingPoints = getLoadingPoints(keyPoints).filter((kp) => !kp.broken);
  if (loadingPoints.length === 0) return null;

  let shortest = loadingPoints[0];
  let minCount = countVehiclesAtLoadingPoint(vehicles, shortest.id);

  for (let i = 1; i < loadingPoints.length; i++) {
    const count = countVehiclesAtLoadingPoint(vehicles, loadingPoints[i].id);
    if (count < minCount) {
      minCount = count;
      shortest = loadingPoints[i];
    }
  }

  return shortest;
}

export function findNearestUnloading(
  position: Point,
  keyPoints: KeyPoint[],
): KeyPoint | null {
  const unloadingPoints = getUnloadingPoints(keyPoints);
  if (unloadingPoints.length === 0) return null;

  let nearest = unloadingPoints[0];
  let minDist = distance(position, nearest.position);

  for (let i = 1; i < unloadingPoints.length; i++) {
    const d = distance(position, unloadingPoints[i].position);
    if (d < minDist) {
      minDist = d;
      nearest = unloadingPoints[i];
    }
  }

  return nearest;
}

export function getVehicleSpeed(vehicle: Vehicle): number {
  const isEmpty = vehicle.currentLoad === 0;
  return isEmpty ? vehicle.speedEmpty : vehicle.speedFull;
}

function kmhToPixelsPerSecond(kmh: number): number {
  return ((kmh * 1000) / 3600) * 0.05;
}

export function moveAlongPath(vehicle: Vehicle, deltaTime: number): boolean {
  if (
    !vehicle.currentPath ||
    vehicle.pathIndex >= vehicle.currentPath.length - 1
  ) {
    return true;
  }

  const speedKmh = getVehicleSpeed(vehicle);
  const speedPxPerSec = kmhToPixelsPerSecond(speedKmh);
  let remainingDist = speedPxPerSec * deltaTime;

  while (
    remainingDist > 0 &&
    vehicle.pathIndex < vehicle.currentPath.length - 1
  ) {
    const target = vehicle.currentPath[vehicle.pathIndex + 1];
    const distToNext = distance(vehicle.position, target);

    if (distToNext <= remainingDist) {
      vehicle.position.x = target.x;
      vehicle.position.y = target.y;
      vehicle.pathIndex++;
      remainingDist -= distToNext;
    } else {
      const ratio = remainingDist / distToNext;
      vehicle.position.x += (target.x - vehicle.position.x) * ratio;
      vehicle.position.y += (target.y - vehicle.position.y) * ratio;
      remainingDist = 0;
    }
  }

  return vehicle.pathIndex >= vehicle.currentPath.length - 1;
}

export function consumeFuel(vehicle: Vehicle, distanceKm: number): void {
  const consumption = (vehicle.fuelConsumption / 100) * distanceKm;
  vehicle.fuel = Math.max(0, vehicle.fuel - consumption);
}

export function needsRefuel(vehicle: Vehicle): boolean {
  return vehicle.fuel / vehicle.maxFuel < 0.2;
}

export function setVehiclePath(vehicle: Vehicle, path: Path): void {
  vehicle.currentPath = [...path.points];
  vehicle.pathIndex = 0;
  vehicle.targetPointId = path.toId;
}

export function getStatusText(status: VehicleStatus): string {
  const statusMap: Record<VehicleStatus, string> = {
    idle: "空闲",
    emptyDriving: "空车行驶",
    waitingLoading: "等待装载",
    loading: "装载中",
    fullDriving: "重车行驶",
    waitingUnloading: "等待卸载",
    unloading: "卸载中",
    goingToGas: "前往加油",
    refueling: "加油中",
  };
  return statusMap[status] || "未知";
}

export function getStatusColor(status: VehicleStatus): string {
  const colorMap: Record<VehicleStatus, string> = {
    idle: "#9ca3af",
    emptyDriving: "#3b82f6",
    waitingLoading: "#3b82f6",
    loading: "#3b82f6",
    fullDriving: "#f97316",
    waitingUnloading: "#f97316",
    unloading: "#f97316",
    goingToGas: "#eab308",
    refueling: "#eab308",
  };
  return colorMap[status] || "#9ca3af";
}

export function getSimpleStatusColor(status: VehicleStatus): string {
  if (
    status === "emptyDriving" ||
    status === "waitingLoading" ||
    status === "loading"
  ) {
    return "#3b82f6";
  }
  if (
    status === "fullDriving" ||
    status === "waitingUnloading" ||
    status === "unloading"
  ) {
    return "#f97316";
  }
  if (status === "goingToGas" || status === "refueling") {
    return "#eab308";
  }
  return "#9ca3af";
}
