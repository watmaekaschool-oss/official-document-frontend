import { SESSION_CHANNEL_NAME } from '../../stores/authStore';

export type SessionSyncEvent = 'login' | 'logout';

export function publishSessionSyncEvent(type: SessionSyncEvent): void {
  try {
    const channel = new BroadcastChannel(SESSION_CHANNEL_NAME);
    channel.postMessage({ type, timestamp: Date.now() });
    channel.close();
  } catch {
    // localStorage's storage event is the fallback for other tabs.
  }
}
