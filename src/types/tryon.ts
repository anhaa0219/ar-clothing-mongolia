export type TrackingState = 'ok' | 'lost';
export type Framing = 'upper' | 'full';

export type EngineStats = {
  renderFps: number;
  trackFps: number;
  tracking: TrackingState;
  framing: Framing;
};
