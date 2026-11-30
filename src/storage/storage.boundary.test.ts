export {};
async function loadSources() {
    const fs = await import(/* @vite-ignore */ ['node', 'fs'].join(':')) as { readdirSync(p: string, options: { withFileTypes: true }): { name: string; isDirectory(): boolean }[]; readFileSync(p: string, e: 'utf8'): string };
    const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(dir + '/' + e.name) : [dir + '/' + e.name]);
    return Object.fromEntries(walk('src').filter(p => /\.tsx?$/.test(p) && !p.includes('.test.')).map(p => [p, fs.readFileSync(p, 'utf8')]));
}
const imports = (s: string) => [...s.matchAll(/\b(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]/g)].map(m => m[1]).sort();
// T31
test("boundary: storage source inventory is exact and imports stay inside storage and the audio port", async () => {
    const sources = await loadSources(); expect(Object.keys(sources).filter(p => p.startsWith('src/storage/')).sort()).toEqual(['src/storage/fakeStorage.ts', 'src/storage/prefs.ts', 'src/storage/store.ts']);
    for (const path of ['src/storage/fakeStorage.ts', 'src/storage/prefs.ts', 'src/storage/store.ts']) expect(sources[path].length).toBeGreaterThan(0);
    for (const path of ['src/storage/prefs.ts', 'src/storage/store.ts']) for (const i of imports(sources[path])) expect(['./prefs', '../audio/port']).toContain(i);
    expect(sources['src/storage/store.ts']).toContain('export function createPreferenceStore');
});
// T32
test("boundary: storage sources contain no network, file, timer, clock, DOM or console tokens", async () => {
    const sources = await loadSources();
    for (const path of ['src/storage/prefs.ts', 'src/storage/store.ts']) {
        const s = sources[path];
        for (const token of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'sessionStorage', 'indexedDB', 'FileReader', 'showOpenFilePicker', 'AudioContext', 'webkitAudioContext', 'setTimeout', 'setInterval', 'Date', 'performance', 'console', 'document', 'window', 'Math\\.random']) expect(s).not.toMatch(new RegExp('\\b' + token + '\\b'));
        expect(s).not.toMatch(/\.(?:clear|key)\s*\(|https?:\/\//);
    }
    expect(sources['src/storage/prefs.ts']).toContain("'glow-snake-arcade/v1'"); expect(sources['src/storage/store.ts']).toContain("'glow-snake-arcade/probe'");
    for (const [path, s] of Object.entries(sources)) { if (path !== 'src/storage/prefs.ts') expect(s).not.toContain('glow-snake-arcade/v1'); if (path !== 'src/storage/store.ts') expect(s).not.toContain('glow-snake-arcade/probe'); }
    expect(sources['src/storage/store.ts']).toMatch(/\blocalStorage\b/);
});
// T33
test("boundary: localStorage is named only by the store; the fake is test-only; App and session use the store", async () => {
    const sources = await loadSources();
    for (const [path, s] of Object.entries(sources)) { if (path !== 'src/storage/store.ts') expect(s).not.toMatch(/\blocalStorage\b/); for (const i of imports(s)) expect(i).not.toContain('fakeStorage'); }
    const app = sources['src/App.tsx'], session = sources['src/app/session.ts'], notice = sources['src/ui/StorageNotice.tsx'];
    expect(app).toContain('store: createPreferenceStore(getBrowserStorage())'); expect(app).toContain('status={snapshot.storageStatus}');
    expect(imports(session)).toEqual(['../audio/port', '../game', '../storage/store']); expect(imports(notice)).toEqual(['../storage/store']);
    expect(imports(app)).toEqual(['./app/session', './sound/webAudio', './loop/loop', './render/renderer', './storage/store', './ui/CreditsDialog', './ui/GameCanvas', './ui/GameOverDialog', './ui/Hud', './ui/StartOverlay', './ui/StorageNotice', './ui/styles.css', './ui/useSession', 'react'].sort());
    for (const s of [session, notice]) for (const re of [/\bMath\.random\b/g, /\bwindow\b/g, /\bdocument\b/g]) expect([...s.matchAll(re)]).toHaveLength(0);
    expect([...app.matchAll(/\bMath\.random\b/g)]).toHaveLength(1); expect([...app.matchAll(/\bwindow\b/g)]).toHaveLength(9); expect([...app.matchAll(/\bdocument\b/g)]).toHaveLength(2);
});
