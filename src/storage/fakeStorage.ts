import { PREFS_KEY } from './prefs';
import { PROBE_KEY } from './store';

export type StorageCall = { op: 'getItem' | 'setItem' | 'removeItem' | 'clear' | 'key' | 'length'; key?: string; value?: string };
export type FakeStorage = Storage & { readonly calls: StorageCall[]; readonly data: Map<string, string> };
export function fakeStorage(options: {
    initial?: Record<string, string>;
    fail?: (op: 'getItem' | 'setItem' | 'removeItem', key: string, prefsWrites: number) => boolean;
    probeMismatch?: boolean;
} = {}): FakeStorage {
    const calls: StorageCall[] = [], data = new Map(Object.entries(options.initial ?? {}));
    let prefsWrites = 0;
    const record = (op: 'getItem' | 'setItem' | 'removeItem', key: string, value?: string) => {
        calls.push(value === undefined ? { op, key } : { op, key, value });
        const before = prefsWrites;
        if (op === 'setItem' && key === PREFS_KEY) prefsWrites++;
        if (options.fail?.(op, key, before)) throw new DOMException('Storage denied', 'QuotaExceededError');
    };
    return {
        calls, data,
        get length() { calls.push({ op: 'length' }); return data.size; },
        clear() { calls.push({ op: 'clear' }); data.clear(); },
        key(index) { calls.push({ op: 'key', key: String(index) }); return [...data.keys()][index] ?? null; },
        getItem(key) { record('getItem', key); return options.probeMismatch && key === PROBE_KEY ? null : data.get(key) ?? null; },
        setItem(key, value) { record('setItem', key, value); data.set(key, value); },
        removeItem(key) { record('removeItem', key); data.delete(key); },
    };
}
export function throwingStorage(): FakeStorage { return fakeStorage({ fail: () => true }); }
export function failAfterWrites(n: number): FakeStorage {
    return fakeStorage({ fail: (op, key, writes) => op === 'setItem' && key === PREFS_KEY && writes >= n });
}
