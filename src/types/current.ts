/**
 * CURRENT — BT.xyz real-time signal intelligence layer.
 *
 * CURRENT is BT.xyz's name for the real-time signal intelligence system.
 * It reads what's alive now: signal activity, resonance patterns, what's moving
 * through the platform in the present moment.
 *
 * Internal ecosystem name: SENTRA (ELL). BT.xyz owns CURRENT as its IP.
 * Phase 2 feature — types preserved here for when the layer is built.
 */

export enum SignalType {
  VAULT_ACTIVITY = "VAULT_ACTIVITY",        // action in the creator's Vault workspace
  SOCIAL_ACTIVITY = "SOCIAL_ACTIVITY",      // post, interaction, attunement in the feed
  EXPLICIT_ENTRY = "EXPLICIT_ENTRY",        // creator manually logged something
  CORRECTION = "CORRECTION",               // creator corrected a previous signal
}

export enum SignalSource {
  CURRENT = "CURRENT",                      // captured by the CURRENT layer itself
  VAULT = "VAULT",                          // originated in the VAULT workspace
  FEED = "FEED",                            // originated in the social feed
  CREATOR = "CREATOR",                      // manually submitted by the creator
}

export interface Signal {
  id: string;
  userId: string;
  type: SignalType;
  source: SignalSource;
  payload: Record<string, unknown>;
  capturedAt: string;
}

export interface CurrentProfile {
  userId: string;
  signals: Signal[];
  lastUpdated: string;
}
