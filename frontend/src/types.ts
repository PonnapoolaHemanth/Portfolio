export * from './types/portfolio';

export type Scene = 'street' | 'interior';

export type ChatAction = 'NONE' | 'ENTER_BUILDING' | 'FOCUS_STATION';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatResponse {
  reply: string;
  action: ChatAction;
  buildingId: string | null;
  stationId: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  action?: ChatAction;
  buildingId?: string | null;
  stationId?: string | null;
  source?: 'llm' | 'fallback' | 'offline';
}

export interface HealthStatus {
  status: string;
  llm: 'up' | 'down' | 'unknown';
  model: string;
  mode: 'llm' | 'fallback' | 'offline';
}
