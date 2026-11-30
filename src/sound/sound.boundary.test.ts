import { MUSIC_NOTICES } from './notices';
async function loadSources() {
    const fs = await import(/* @vite-ignore */ ['node', 'fs'].join(':')) as {
        readdirSync(p: string, o: {
            withFileTypes: true;
        }): {
            name: string;
            isDirectory(): boolean;
        }[];
        readFileSync(p: string, e: 'utf8'): string;
    };
    const walk = (p: string): string[] => fs.readdirSync(p, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(p + '/' + e.name) : [p + '/' + e.name]);
    return Object.fromEntries(walk('src').filter(p => /\.tsx?$/.test(p) && !p.includes('.test.')).map(p => [p, fs.readFileSync(p, 'utf8')]));
}
const imports = (s: string) => [...s.matchAll(/\b(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]/g)].map(m => m[1]);
// T21
test("boundary: sound source inventory and imports are exact; the fake is test-only", async () => {
    const sources = await loadSources(), expected = ['fakeAudioContext.ts', 'notices.ts', 'sequencer.ts', 'sfx.ts', 'tracks.ts', 'webAudio.ts'];
    expect(Object.keys(sources).filter(p => p.startsWith('src/sound/')).sort()).toEqual(expected.map(p => 'src/sound/' + p));
    expected.forEach(p => expect(sources['src/sound/' + p].length).toBeGreaterThan(0));
    const allowed: Record<string, string[]> = { 'tracks.ts': ['../audio/port'], 'sequencer.ts': ['./tracks'], 'sfx.ts': ['../audio/port', './tracks'], 'notices.ts': ['../audio/port'], 'webAudio.ts': ['../audio/port', './tracks', './sequencer', './sfx'] };
    for (const [p, list] of Object.entries(allowed))
        for (const i of imports(sources['src/sound/' + p]))
            expect(list).toContain(i);
    const incoming = [];
    for (const [p, s] of Object.entries(sources))
        for (const i of imports(s)) {
            expect(i).not.toContain('fakeAudioContext');
            if (i.includes('sound/'))
                incoming.push([p, i]);
        }
    expect(incoming.sort()).toEqual([['src/App.tsx', './sound/webAudio'], ['src/ui/CreditsDialog.tsx', '../sound/notices']]);
    expect(sources['src/App.tsx']).toContain('audio: createWebAudio(window)');
    expect(sources['src/App.tsx']).not.toContain('createNullAudio');
    expect(sources['src/app/session.ts']).toContain('audioAvailable = audio.available()');
});
// T22
test("boundary: Web Audio and timers only in webAudio.ts via win; no network, storage, DOM-global, clock, random or URL tokens", async () => {
    const sources = await loadSources();
    const forbidden = ['window', 'document', 'globalThis', 'navigator', 'Math\\.random', 'Date', 'performance', 'console', 'localStorage', 'sessionStorage', 'indexedDB', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'FileReader', 'showOpenFilePicker', 'createObjectURL', 'process', 'require', 'clearInterval'];
    for (const file of ['tracks', 'sequencer', 'sfx', 'notices', 'webAudio']) {
        const s = sources['src/sound/' + file + '.ts'];
        for (const token of [...forbidden, ...(file === 'webAudio' ? [] : ['AudioContext', 'webkitAudioContext', 'setTimeout', 'setInterval', 'clearTimeout'])])
            expect(s).not.toMatch(new RegExp('\\b' + token + '\\b'));
        expect(s).not.toMatch(/https?:\/\//);
    }
    const web = sources['src/sound/webAudio.ts'];
    for (const m of web.matchAll(/\b(setInterval|setTimeout|clearTimeout)\b/g))
        expect(web.slice(m.index! - 4, m.index)).toBe('win.');
    for (const m of web.matchAll(/\.(create\w+)\(/g))
        expect(['createGain', 'createOscillator', 'createBufferSource', 'createBuffer', 'createDynamicsCompressor', 'createAnalyser']).toContain(m[1]);
    for (const m of web.matchAll(/\.(setValueAtTime|linearRampToValueAtTime|cancelScheduledValues|exponentialRampToValueAtTime|setTargetAtTime|setValueCurveAtTime)\(/g))
        expect(['setValueAtTime', 'linearRampToValueAtTime', 'cancelScheduledValues']).toContain(m[1]);
    const notices = sources['src/sound/notices.ts'];
    expect(notices).not.toContain('`');
    MUSIC_NOTICES.forEach(n => expect(notices).toContain("text: '" + n.text + "'"));
});
