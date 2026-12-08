import { getStation, isBuildingId, STATION_TO_BUILDING } from '../data/portfolioData';
import { useWorldStore } from '../store/useWorldStore';
import type { ChatResponse } from '../types';

function scrollToSection(res: ChatResponse): void {
  const targetId =
    (res.stationId && STATION_TO_BUILDING[res.stationId]) ||
    (isBuildingId(res.buildingId) ? res.buildingId : null);

  if (!targetId) return;

  const section = document.getElementById(`section-${targetId}`);
  if (section) {
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    section.focus({ preventScroll: true });
  }

  if (res.stationId && getStation(res.stationId)) {
    useWorldStore.getState().openStation(res.stationId);
  }
}

export function runAction(res: ChatResponse): void {
  const s = useWorldStore.getState();

  if (s.readerMode) {
    scrollToSection(res);
    return;
  }

  if (res.action === 'FOCUS_STATION' && res.stationId && getStation(res.stationId)) {
    s.focusStation(res.stationId);
    return;
  }

  if (res.action === 'ENTER_BUILDING' && isBuildingId(res.buildingId)) {
    s.walkToBuilding(res.buildingId);
  }
}
