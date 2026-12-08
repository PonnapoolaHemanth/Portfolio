import { create } from 'zustand';
import {
  BUILDING_COORDS,
  STATION_TO_BUILDING,
  portfolio,
} from '../data/portfolioData';
import type { BuildingId, ChatMessage, Scene } from '../types';

export type WalkTarget =
  | { kind: 'building'; id: BuildingId }
  | { kind: 'station'; id: string }
  | null;

interface WorldState {
  scene: Scene;
  activeBuildingId: BuildingId | null;
  lastStreetBuildingId: BuildingId | null;
  hoveredBuildingId: BuildingId | null;
  walkPath: [number, number, number][] | null;
  walkTarget: WalkTarget;
  pendingStationId: string | null;
  openStationId: string | null;
  characterPos: [number, number, number];
  readerMode: boolean;
  chatOpen: boolean;
  chatPending: boolean;
  messages: ChatMessage[];

  setHoveredBuilding: (id: BuildingId | null) => void;
  setCharacterPos: (pos: [number, number, number]) => void;
  setWalkToStation: (stationId: string, approachPos: [number, number, number]) => void;
  consumePendingStation: () => string | null;
  walkToBuilding: (id: BuildingId, opts?: { stationId?: string }) => void;
  enterBuilding: (id: BuildingId) => void;
  exitBuilding: () => void;
  focusStation: (stationId: string) => void;
  openStation: (id: string | null) => void;
  cancelWalk: () => void;
  setReaderMode: (v: boolean) => void;
  toggleChat: () => void;
  setChatOpen: (v: boolean) => void;
  setChatPending: (v: boolean) => void;
  pushMessage: (m: ChatMessage) => void;
}

function buildStreetPath(
  from: [number, number, number],
  buildingId: BuildingId
): [number, number, number][] {
  const door = BUILDING_COORDS[buildingId].door;
  const clampedX = Math.max(-6, Math.min(6, from[0]));
  const waypoints: [number, number, number][] = [];

  if (Math.abs(from[2] - door[2]) > 0.75) {
    waypoints.push([clampedX, 0, from[2]]);
    waypoints.push([0, 0, from[2]]);
    waypoints.push([0, 0, door[2]]);
  }
  waypoints.push([door[0], 0, door[2]]);
  return waypoints;
}

export const useWorldStore = create<WorldState>((set, get) => ({
  scene: 'street',
  activeBuildingId: null,
  lastStreetBuildingId: null,
  hoveredBuildingId: null,
  walkPath: null,
  walkTarget: null,
  pendingStationId: null,
  openStationId: null,
  characterPos: [0, 0, 26],
  readerMode: false,
  chatOpen: false,
  chatPending: false,
  messages: [
    {
      id: 'welcome-msg',
      role: 'assistant',
      content: `Hi! I'm the AI guide for ${portfolio.owner.name}'s 3D neighborhood. Click any building, walk with WASD/arrows, or ask me a question and I'll take you right there.`,
      action: 'NONE',
      source: 'fallback',
    },
  ],

  setHoveredBuilding: (id) => set({ hoveredBuildingId: id }),

  setCharacterPos: (pos) => set({ characterPos: pos }),

  setWalkToStation: (stationId, approachPos) =>
    set({
      openStationId: null,
      walkPath: [approachPos],
      walkTarget: { kind: 'station', id: stationId },
    }),

  consumePendingStation: () => {
    const pending = get().pendingStationId;
    if (pending) {
      set({ pendingStationId: null });
    }
    return pending;
  },

  walkToBuilding: (id, opts) => {
    const state = get();
    const pendingStationId = opts?.stationId ?? null;

    if (state.scene === 'interior') {
      if (state.activeBuildingId === id) {
        set({
          openStationId: null,
          pendingStationId,
          walkPath: null,
          walkTarget: null,
        });
        return;
      }
      // Exit current building instantly to its street door, then walk to new building
      const exitDoor = state.lastStreetBuildingId
        ? BUILDING_COORDS[state.lastStreetBuildingId].door
        : ([0, 0, 26] as [number, number, number]);
      const streetStart: [number, number, number] = [
        exitDoor[0] > 0 ? 5.2 : -5.2,
        0,
        exitDoor[2],
      ];
      set({
        scene: 'street',
        activeBuildingId: null,
        openStationId: null,
        hoveredBuildingId: null,
        characterPos: streetStart,
        pendingStationId,
        walkPath: buildStreetPath(streetStart, id),
        walkTarget: { kind: 'building', id },
      });
      return;
    }

    const path = buildStreetPath(state.characterPos, id);
    set({
      openStationId: null,
      pendingStationId,
      walkPath: path,
      walkTarget: { kind: 'building', id },
    });
  },

  enterBuilding: (id) =>
    set({
      scene: 'interior',
      activeBuildingId: id,
      lastStreetBuildingId: id,
      hoveredBuildingId: null,
      walkPath: null,
      walkTarget: null,
      openStationId: null,
      characterPos: [0, 0, 4.4],
    }),

  exitBuilding: () => {
    const lastId = get().lastStreetBuildingId ?? get().activeBuildingId;
    const door = lastId ? BUILDING_COORDS[lastId].door : ([0, 0, 26] as [number, number, number]);
    const streetSpawn: [number, number, number] = lastId
      ? [door[0] > 0 ? 5.0 : -5.0, 0, door[2]]
      : [0, 0, 26];
    set({
      scene: 'street',
      activeBuildingId: null,
      hoveredBuildingId: null,
      walkPath: null,
      walkTarget: null,
      pendingStationId: null,
      openStationId: null,
      characterPos: streetSpawn,
    });
  },

  focusStation: (stationId) => {
    const buildingId = STATION_TO_BUILDING[stationId];
    if (!buildingId) return;
    const state = get();

    if (state.scene === 'interior' && state.activeBuildingId === buildingId) {
      set({
        openStationId: null,
        walkPath: null,
        walkTarget: null,
        pendingStationId: stationId,
      });
      return;
    }

    state.walkToBuilding(buildingId, { stationId });
  },

  openStation: (id) =>
    set({
      openStationId: id,
      walkPath: null,
      walkTarget: null,
    }),

  cancelWalk: () =>
    set({
      walkPath: null,
      walkTarget: null,
      pendingStationId: null,
    }),

  setReaderMode: (v) =>
    set({
      readerMode: v,
      walkPath: null,
      walkTarget: null,
    }),

  toggleChat: () => set((s) => ({ chatOpen: !s.chatOpen })),

  setChatOpen: (v) => set({ chatOpen: v }),

  setChatPending: (v) => set({ chatPending: v }),

  pushMessage: (m) =>
    set((s) => ({
      messages: [...s.messages.slice(-30), m],
    })),
}));
