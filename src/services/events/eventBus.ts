// ============================================
// GENESIS EVENT BUS
// Communication layer with GENESIS multi-agent platform
// ============================================

import type { GenesisEvent, GenesisEventType, AgentRecommendation } from '../../types';
import { config } from '../../config';

type EventCallback<T = unknown> = (event: GenesisEvent<T>) => void;

class GenesisEventBus {
  private listeners: Map<GenesisEventType, Set<EventCallback>> = new Map();
  private endpoint: string;
  private isConnected: boolean = false;

  constructor() {
    this.endpoint = config.genesis.eventEndpoint;
  }

  /**
   * Emit an event to the GENESIS platform
   */
  async emit<T>(type: GenesisEventType, payload: T, userId?: string): Promise<boolean> {
    const event: GenesisEvent<T> = {
      type,
      source: 'genesis-biomechanics',
      timestamp: Date.now(),
      payload,
      userId,
    };

    // Notify local listeners
    this.notifyListeners(event);

    // Send to GENESIS platform if configured
    if (this.endpoint) {
      try {
        const response = await fetch(this.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Source': 'genesis-biomechanics',
          },
          body: JSON.stringify(event),
        });

        if (!response.ok) {
          console.error('[EventBus] Failed to emit event:', response.statusText);
          return false;
        }

        if (config.features.debugMode) {
          console.log('[EventBus] Event emitted:', type, payload);
        }

        return true;
      } catch (error) {
        console.error('[EventBus] Error emitting event:', error);
        return false;
      }
    }

    return true;
  }

  /**
   * Subscribe to events from GENESIS platform
   */
  subscribe<T>(type: GenesisEventType, callback: EventCallback<T>): () => void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }

    this.listeners.get(type)!.add(callback as EventCallback);

    // Return unsubscribe function
    return () => {
      this.listeners.get(type)?.delete(callback as EventCallback);
    };
  }

  /**
   * Subscribe to all events
   */
  subscribeAll(callback: EventCallback): () => void {
    const unsubscribes: (() => void)[] = [];

    const eventTypes: GenesisEventType[] = [
      'biomech.analysis.started',
      'biomech.analysis.completed',
      'biomech.issue.detected',
      'user.quota.depleted',
      'user.quota.warning',
      'user.upgrade.requested',
      'genesis.recommendation.received',
    ];

    eventTypes.forEach((type) => {
      unsubscribes.push(this.subscribe(type, callback));
    });

    return () => unsubscribes.forEach((unsub) => unsub());
  }

  /**
   * Notify all listeners of an event
   */
  private notifyListeners<T>(event: GenesisEvent<T>): void {
    const callbacks = this.listeners.get(event.type);
    if (callbacks) {
      callbacks.forEach((callback) => {
        try {
          callback(event);
        } catch (error) {
          console.error('[EventBus] Listener error:', error);
        }
      });
    }
  }

  /**
   * Connect to GENESIS WebSocket for real-time recommendations
   * (To be implemented when GENESIS platform is ready)
   */
  async connect(): Promise<void> {
    if (this.isConnected || !this.endpoint) return;

    // Future: WebSocket connection to GENESIS
    // const ws = new WebSocket(this.endpoint.replace('http', 'ws'));
    // ws.onmessage = (event) => {
    //   const data = JSON.parse(event.data) as GenesisEvent;
    //   this.notifyListeners(data);
    // };

    this.isConnected = true;
    console.log('[EventBus] Connected to GENESIS platform');
  }

  /**
   * Disconnect from GENESIS
   */
  disconnect(): void {
    this.isConnected = false;
    this.listeners.clear();
  }
}

// Singleton instance
export const eventBus = new GenesisEventBus();

// --- Convenience Functions ---

/**
 * Emit analysis completed event
 */
export async function emitAnalysisCompleted(
  result: unknown,
  userId?: string
): Promise<void> {
  await eventBus.emit('biomech.analysis.completed', result, userId);
}

/**
 * Emit issue detected event
 */
export async function emitIssueDetected(
  issue: unknown,
  userId?: string
): Promise<void> {
  await eventBus.emit('biomech.issue.detected', issue, userId);
}

/**
 * Emit quota depleted event
 */
export async function emitQuotaDepleted(userId: string): Promise<void> {
  await eventBus.emit('user.quota.depleted', { userId }, userId);
}

/**
 * Emit upgrade requested event
 */
export async function emitUpgradeRequested(
  userId: string,
  targetPlan: string
): Promise<void> {
  await eventBus.emit('user.upgrade.requested', { userId, targetPlan }, userId);
}

/**
 * Subscribe to recommendations from other GENESIS agents
 */
export function onAgentRecommendation(
  callback: (recommendation: AgentRecommendation) => void
): () => void {
  return eventBus.subscribe<AgentRecommendation>(
    'genesis.recommendation.received',
    (event) => callback(event.payload)
  );
}
