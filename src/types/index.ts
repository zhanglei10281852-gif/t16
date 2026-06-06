export interface Point {
  x: number;
  y: number;
}

export type PointType = "loading" | "unloading" | "gasStation";

export interface KeyPoint {
  id: string;
  name: string;
  type: PointType;
  position: Point;
  broken?: boolean;
}

export interface Path {
  id: string;
  fromId: string;
  toId: string;
  points: Point[];
}

export type VehicleStatus =
  | "idle"
  | "emptyDriving"
  | "waitingLoading"
  | "loading"
  | "fullDriving"
  | "waitingUnloading"
  | "unloading"
  | "goingToGas"
  | "refueling";

export interface Vehicle {
  id: string;
  number: number;
  status: VehicleStatus;
  position: Point;
  fuel: number;
  maxFuel: number;
  fuelConsumption: number;
  speedEmpty: number;
  speedFull: number;
  loadCapacity: number;
  currentLoad: number;
  currentPath: Point[] | null;
  pathIndex: number;
  targetPointId: string | null;
  statusTimer: number;
  todayTrips: number;
  todayLoads: number;
  totalWaitTime: number;
  waitStartTime: number;
}

export interface MinePitLayer {
  points: Point[];
  color: string;
}

export interface SimulationStats {
  totalTransport: number;
  loadingEfficiency: Record<string, number>;
  avgWaitTime: number;
}
