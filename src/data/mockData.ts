import type { Point, KeyPoint, Path, MinePitLayer, Vehicle } from "../types";

const MAP_WIDTH = 1200;
const MAP_HEIGHT = 800;
const PIT_CENTER_X = 500;
const PIT_CENTER_Y = 400;

function generateIrregularPolygon(
  centerX: number,
  centerY: number,
  baseRadius: number,
  numPoints: number,
  irregularity: number,
): Point[] {
  const points: Point[] = [];
  const angleStep = (Math.PI * 2) / numPoints;

  for (let i = 0; i < numPoints; i++) {
    const angle = i * angleStep;
    const noise = (Math.sin(i * 2.5) + Math.cos(i * 3.7)) * irregularity;
    const radius = baseRadius + noise * baseRadius * 0.3;
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;
    points.push({ x, y });
  }

  return points;
}

export function generateMinePitLayers(): MinePitLayer[] {
  const layers: MinePitLayer[] = [];
  const numLayers = 6;
  const maxRadius = 320;
  const minRadius = 80;
  const radiusStep = (maxRadius - minRadius) / numLayers;

  const grayColors = [
    "#7a7a7a",
    "#6e6e6e",
    "#626262",
    "#565656",
    "#4a4a4a",
    "#3e3e3e",
  ];

  for (let i = 0; i < numLayers; i++) {
    const radius = maxRadius - i * radiusStep;
    const points = generateIrregularPolygon(
      PIT_CENTER_X,
      PIT_CENTER_Y,
      radius,
      16 + i * 2,
      0.15 + i * 0.03,
    );
    layers.push({
      points,
      color: grayColors[i] || "#555555",
    });
  }

  return layers;
}

export function generateKeyPoints(): KeyPoint[] {
  return [
    {
      id: "loading-1",
      name: "装载点 1号",
      type: "loading",
      position: { x: 280, y: 280 },
      broken: false,
    },
    {
      id: "loading-2",
      name: "装载点 2号",
      type: "loading",
      position: { x: 720, y: 260 },
      broken: false,
    },
    {
      id: "loading-3",
      name: "装载点 3号",
      type: "loading",
      position: { x: 500, y: 560 },
      broken: false,
    },
    {
      id: "unloading-1",
      name: "排土场 1号",
      type: "unloading",
      position: { x: 1050, y: 180 },
      broken: false,
    },
    {
      id: "unloading-2",
      name: "排土场 2号",
      type: "unloading",
      position: { x: 1080, y: 600 },
      broken: false,
    },
    {
      id: "gas-station",
      name: "加油站",
      type: "gasStation",
      position: { x: 150, y: 620 },
      broken: false,
    },
  ];
}

export function generatePaths(keyPoints: KeyPoint[]): Path[] {
  const paths: Path[] = [];

  const loadingPoints = keyPoints.filter((kp) => kp.type === "loading");
  const unloadingPoints = keyPoints.filter((kp) => kp.type === "unloading");
  const gasStation = keyPoints.find((kp) => kp.type === "gasStation")!;

  loadingPoints.forEach((lp, li) => {
    unloadingPoints.forEach((up, ui) => {
      const midX = (lp.position.x + up.position.x) / 2 + (li - 1) * 40;
      const midY = (lp.position.y + up.position.y) / 2 + (ui - 0.5) * 30;

      const forwardPoints: Point[] = [
        lp.position,
        { x: midX - 30, y: midY - 20 },
        { x: midX + 20, y: midY + 10 },
        up.position,
      ];

      paths.push({
        id: `path-${lp.id}-${up.id}`,
        fromId: lp.id,
        toId: up.id,
        points: forwardPoints,
      });

      const backwardPoints: Point[] = [
        up.position,
        { x: midX + 30, y: midY + 20 },
        { x: midX - 20, y: midY - 10 },
        lp.position,
      ];

      paths.push({
        id: `path-${up.id}-${lp.id}`,
        fromId: up.id,
        toId: lp.id,
        points: backwardPoints,
      });
    });
  });

  loadingPoints.forEach((lp) => {
    const midX = (lp.position.x + gasStation.position.x) / 2;
    const midY = (lp.position.y + gasStation.position.y) / 2 + 20;

    paths.push({
      id: `path-gas-${lp.id}`,
      fromId: gasStation.id,
      toId: lp.id,
      points: [
        gasStation.position,
        { x: midX + 20, y: midY - 10 },
        { x: midX - 10, y: midY + 20 },
        lp.position,
      ],
    });

    paths.push({
      id: `path-${lp.id}-gas`,
      fromId: lp.id,
      toId: gasStation.id,
      points: [
        lp.position,
        { x: midX - 20, y: midY + 10 },
        { x: midX + 10, y: midY - 20 },
        gasStation.position,
      ],
    });
  });

  unloadingPoints.forEach((up) => {
    const midX = (up.position.x + gasStation.position.x) / 2;
    const midY = (up.position.y + gasStation.position.y) / 2;

    paths.push({
      id: `path-gas-${up.id}`,
      fromId: gasStation.id,
      toId: up.id,
      points: [
        gasStation.position,
        { x: midX + 30, y: midY - 15 },
        { x: midX - 15, y: midY + 25 },
        up.position,
      ],
    });

    paths.push({
      id: `path-${up.id}-gas`,
      fromId: up.id,
      toId: gasStation.id,
      points: [
        up.position,
        { x: midX - 30, y: midY + 15 },
        { x: midX + 15, y: midY - 25 },
        gasStation.position,
      ],
    });
  });

  return paths;
}

export function generateVehicles(): Vehicle[] {
  const vehicles: Vehicle[] = [];
  const startPositions = [
    { x: 200, y: 200 },
    { x: 320, y: 180 },
    { x: 680, y: 180 },
    { x: 800, y: 220 },
    { x: 420, y: 500 },
    { x: 580, y: 500 },
    { x: 250, y: 380 },
    { x: 750, y: 380 },
  ];

  for (let i = 0; i < 8; i++) {
    vehicles.push({
      id: `vehicle-${i + 1}`,
      number: i + 1,
      status: "emptyDriving",
      position: { ...startPositions[i] },
      fuel: 500 - Math.random() * 150,
      maxFuel: 500,
      fuelConsumption: 100,
      speedEmpty: 25,
      speedFull: 15,
      loadCapacity: 50,
      currentLoad: 0,
      currentPath: null,
      pathIndex: 0,
      targetPointId: null,
      statusTimer: 0,
      todayTrips: 0,
      todayLoads: 0,
      totalWaitTime: 0,
      waitStartTime: 0,
    });
  }

  return vehicles;
}

export const MAP_CONFIG = {
  width: MAP_WIDTH,
  height: MAP_HEIGHT,
  pitCenter: { x: PIT_CENTER_X, y: PIT_CENTER_Y },
};
