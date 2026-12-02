export type EntrancePhase = 'loading' | 'completed' | 'transition' | 'interactive';

function createEntranceSession() {
  const listeners = new Set<() => void>();
  return {
    state: 'loading' as EntrancePhase,
    time: 0,
    startedAt: undefined as number | undefined,
    completedAt: undefined as number | undefined,
    transitionAt: undefined as number | undefined,
    doneAt: undefined as number | undefined,
    useArtwork: false,
    focusAfterReveal: false,
    setPhase(phase: EntrancePhase) {
      if (this.state === phase) return;
      this.state = phase;
      if (phase === 'completed') this.completedAt = performance.now();
      if (phase === 'transition') this.transitionAt = performance.now();
      if (phase === 'interactive') this.doneAt = performance.now();
      listeners.forEach(listener => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

declare global {
  interface Window {
    __cinderEntrance?: ReturnType<typeof createEntranceSession>;
  }
}

// Hot reload and React remounts reuse this playhead. A new document gets its own.
export const entranceSession = window.__cinderEntrance ??= createEntranceSession();
export const getEntrancePhase = () => entranceSession.state;
