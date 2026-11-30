// Loader C: the CSS raw import is empty under both glob variants in this harness.
async function loadSources() {
    const fs = await import(/* @vite-ignore */ ['node', 'fs'].join(':')) as {
        readdirSync(p: string): string[];
        readFileSync(p: string, e: 'utf8'): string;
    };
    const paths = ['App.tsx', 'testkit.ts', ...['app', 'audio', 'input', 'loop', 'render', 'ui'].flatMap(dir => fs.readdirSync('src/' + dir).map(name => dir + '/' + name))].filter(p => !p.includes('.test.'));
    const sources = Object.fromEntries(paths.map(p => ['./' + p, fs.readFileSync('src/' + p, 'utf8')]));
    const shipped = Object.fromEntries(Object.entries(sources).filter(([p]) => p !== './testkit.ts'));
    return { sources, shipped };
}
// T62
test("boundary: W02 source inventory is exact", async () => {
    const { sources, shipped } = await loadSources();
    const expected = ['App.tsx', 'testkit.ts', 'loop/loop.ts', 'input/intent.ts', 'input/controller.ts', 'render/palette.ts', 'render/viewport.ts', 'render/sprites.ts', 'render/background.ts', 'render/snakes.ts', 'render/food.ts', 'render/particles.ts', 'render/renderer.ts', 'audio/port.ts', 'app/session.ts', 'ui/GameCanvas.tsx', 'ui/Hud.tsx', 'ui/StartOverlay.tsx', 'ui/AudioControls.tsx', 'ui/GameOverDialog.tsx', 'ui/CreditsDialog.tsx', 'ui/StorageNotice.tsx', 'ui/useSession.ts', 'ui/useDialogFocus.ts', 'ui/styles.css'];
    expect(Object.keys(sources).sort()).toEqual(expected.map(p => './' + p).sort());
    for (const s of Object.values(sources)) {
        expect(typeof s).toBe('string');
        expect(s.length).toBeGreaterThan(0);
    }
    expect(sources['./app/session.ts']).toContain('export function createSession');
    expect(sources['./render/viewport.ts']).toContain('fitViewport');
});
// T63
test("boundary: shell imports reach the core only through its barrel; packages limited to react", async () => {
    const { sources, shipped } = await loadSources();
    for (const source of Object.values(shipped)) {
        for (const match of source.matchAll(/\b(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]/g)) {
            expect(match[1] === 'react' || match[1].startsWith('./') || match[1].startsWith('../')).toBe(true);
            expect(match[1]).not.toMatch(/(^|\/)game\/./);
            expect(match[1]).not.toContain('testkit');
        }
    }
    expect(sources['./App.tsx']).toContain('createSession(');
    expect(sources['./App.tsx']).not.toContain('core:');
});
// T64
test("boundary: no network, storage, file, Web Audio or clock tokens in shell sources", async () => {
    const { sources, shipped } = await loadSources();
    const forbidden = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'localStorage', 'sessionStorage', 'indexedDB', 'FileReader', 'showOpenFilePicker', 'AudioContext', 'webkitAudioContext', 'setTimeout', 'setInterval', 'Date', 'performance', 'console'];
    for (const [path, source] of Object.entries(shipped)) {
        for (const token of forbidden)
            expect(source).not.toMatch(new RegExp('\\b' + token + '\\b'));
        expect(source).not.toMatch(/https?:\/\//);
        expect(source).not.toMatch(/type\s*[=:]\s*["']file["']/);
        if (path !== './App.tsx')
            expect(source).not.toMatch(/\bMath\.random\b/);
    }
    expect(shipped['./App.tsx']).toMatch(/\bMath\.random\b/);
    expect(shipped['./ui/styles.css']).not.toMatch(/url\(|@import/);
});
