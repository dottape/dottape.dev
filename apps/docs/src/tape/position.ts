import type { PlaybackPosition } from './transport';

export type PositionStore = ReturnType<typeof createPositionStore>;

export function createPositionStore(mode: 'personal' | 'guest') {
  // The digest identifies the verified edition. Never retain the file, its name or its contents.
  const memory = new Map<string, PlaybackPosition>();
  const key = (digest: string) => 'dottape.position.' + digest;

  function readPosition(digest: string, capacity: number): PlaybackPosition | undefined {
    let value = memory.get(digest);
    if (!value && mode === 'personal') {
      try { value = JSON.parse(localStorage.getItem(key(digest)) ?? 'null'); }
      catch { return undefined; }
    }
    if (value && (value.side === 0 || value.side === 1) && typeof value.reverse === 'boolean' &&
        Number.isSafeInteger(value.positionMs) && value.positionMs >= 0 && value.positionMs <= capacity) {
      return value;
    }
  }

  function savePosition(digest: string, { side, positionMs, reverse }: PlaybackPosition) {
    const value = { side, positionMs, reverse };
    memory.set(digest, value);
    if (mode === 'guest') return;
    try { localStorage.setItem(key(digest), JSON.stringify(value)); }
    catch { /* The in-memory position remains available when storage is disabled. */ }
  }

  return { readPosition, savePosition };
}
