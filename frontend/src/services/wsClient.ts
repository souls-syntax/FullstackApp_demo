/**
 * Thin STOMP-over-SockJS wrapper around the backend's /ws endpoint.
 *
 * NOTE on auth: the backend's WebSocket handshake is not JWT-gated (see
 * SecurityConfig — `/ws/**` is permitAll), and messages carry explicit
 * examId/studentId fields rather than deriving identity from a connected
 * principal. That's a real, known simplification carried over from how the
 * backend's WebSocket layer was originally built — it's fine for a portfolio
 * build, but a production version would want to authenticate the STOMP
 * CONNECT frame and verify examId/studentId server-side against the session,
 * rather than trusting whatever the client claims.
 */
import { Client, type IFrame, type StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { API_BASE } from './apiClient';

let client: Client | null = null;
let refCount = 0;

/** Derives the SockJS handshake URL from the REST API base (strip trailing /api). */
function wsUrl(): string {
  return API_BASE.replace(/\/api\/?$/, '') + '/ws';
}

export interface ConnectWsOptions {
  onConnect?: () => void;
  onError?: (message: string) => void;
}

export type DisconnectFn = () => void;

/** Idempotent — safe to call from multiple components; connects once and reuses the same client. */
export function connectWs({ onConnect, onError }: ConnectWsOptions = {}): DisconnectFn {
  refCount++;
  if (client && client.active) { onConnect?.(); return disconnectWs; }

  client = new Client({
    webSocketFactory: () => new SockJS(wsUrl()),
    reconnectDelay: 4000,
    onConnect: () => onConnect?.(),
    onStompError: (frame: IFrame) => onError?.(frame.headers?.message || 'WebSocket protocol error'),
    onWebSocketError: () => onError?.('Could not reach the live-monitoring server.'),
  });
  client.activate();
  return disconnectWs;
}

export function disconnectWs(): void {
  refCount = Math.max(0, refCount - 1);
  if (refCount === 0 && client) { client.deactivate(); client = null; }
}

export type Unsubscribe = () => void;

export function subscribeWs(destination: string, callback: (msg: unknown) => void): Unsubscribe {
  if (!client) return () => {};
  const activeClient = client;
  const doSub = (): StompSubscription => activeClient.subscribe(destination, msg => {
    try { callback(JSON.parse(msg.body)); } catch { /* ignore malformed frame */ }
  });
  const sub = activeClient.connected ? doSub() : null;
  if (sub) return () => sub.unsubscribe();

  // Not connected yet — subscribe as soon as the connection opens.
  const prevOnConnect = activeClient.onConnect;
  let liveSub: StompSubscription | null = null;
  activeClient.onConnect = (frame: IFrame) => { prevOnConnect?.(frame); liveSub = doSub(); };
  return () => liveSub?.unsubscribe();
}

export function publishWs(destination: string, body: unknown): boolean {
  if (!client || !client.connected) return false;
  client.publish({ destination, body: JSON.stringify(body) });
  return true;
}
