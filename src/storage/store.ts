import { DEFAULT_PREFS, PREFS_KEY, normalizePrefs, parsePrefs, serializePrefs, type Prefs } from './prefs';

export const PROBE_KEY = 'glow-snake-arcade/probe';
export const PROBE_VALUE = '1';
export type StoreStatus = 'saving' | 'unavailable' | 'failed';
export interface PreferenceStore {
    load(): Prefs;
    save(p: Prefs): { ok: boolean };
    status(): StoreStatus;
}

export function createMemoryStore(initial: Prefs = DEFAULT_PREFS, status: 'unavailable' | 'failed' = 'unavailable'): PreferenceStore {
    let current = normalizePrefs(initial);
    return {
        load: () => ({ ...current }),
        save(p) { current = normalizePrefs(p); return { ok: false }; },
        status: () => status,
    };
}

export function createPreferenceStore(storage: Storage | null | undefined): PreferenceStore {
    if (storage == null) return createMemoryStore();
    let current: Prefs;
    try {
        storage.setItem(PROBE_KEY, PROBE_VALUE);
        const probe = storage.getItem(PROBE_KEY);
        storage.removeItem(PROBE_KEY);
        if (probe !== PROBE_VALUE) throw new Error('Probe mismatch');
        current = parsePrefs(storage.getItem(PREFS_KEY));
    } catch {
        try { storage.removeItem(PROBE_KEY); } catch { /* Best-effort probe cleanup. */ }
        return createMemoryStore();
    }
    let status: StoreStatus = 'saving';
    return {
        load: () => ({ ...current }),
        status: () => status,
        save(p) {
            current = normalizePrefs(p);
            if (status === 'saving') {
                try { storage.setItem(PREFS_KEY, serializePrefs(current)); return { ok: true }; }
                catch { status = 'failed'; }
            }
            return { ok: false };
        },
    };
}

export function getBrowserStorage(): Storage | null {
    try { return globalThis.localStorage ?? null; }
    catch { return null; }
}
