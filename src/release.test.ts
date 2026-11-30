// @vitest-environment node
import { MUSIC_MODES } from './audio/port';
import { MUSIC_NOTICES } from './sound/notices';
async function fsModule() { return await import(/* @vite-ignore */ ['node', 'fs'].join(':')) as {
    readdirSync(p: string, o: {
        withFileTypes: true;
    }): {
        name: string;
        isDirectory(): boolean;
    }[];
    readFileSync(p: string, e: 'utf8'): string;
    readFileSync(p: string): Uint8Array;
    mkdtempSync(p: string): string;
    rmSync(p: string, o: {
        recursive: true;
        force: true;
    }): void;
    existsSync(p: string): boolean;
}; }
async function filesAt(root: string) { const fs = await fsModule(); const walk = (p: string): string[] => fs.readdirSync(p, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(p + '/' + e.name) : [p + '/' + e.name]); return walk(root); }
// T35
test("release: shipped sources have no network, file-picker, external URL or media-file surface", async () => { const fs = await fsModule(), files = (await filesAt('src')).filter(p => /\.(tsx?|css)$/.test(p) && !p.includes('.test.')); expect(files.length).toBeGreaterThanOrEqual(40); for (const p of files) {
    const s = fs.readFileSync(p, 'utf8');
    expect(s).not.toMatch(/\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection|importScripts|serviceWorker|FileReader|showOpenFilePicker|showDirectoryPicker|createObjectURL|DataTransfer|webkitdirectory|HTMLAudioElement|onDrop|ondrop)\b/);
    expect(s).not.toMatch(/https?:\/\/|new Audio\(|<audio|type\s*[=:]\s*['"]file['"]/);
    for (const m of s.matchAll(/\b(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]/g))
        expect(m[1]).not.toMatch(/\.(mp3|ogg|wav|m4a|aac|flac|opus|webm|mp4|png|jpe?g|gif|webp|avif|svg|ico|bmp|woff2?|ttf|otf)$|\?url/);
} expect(fs.readFileSync('index.html', 'utf8')).not.toMatch(/https?:\/\//); expect(MUSIC_MODES).toEqual(['arcade', 'ambient', 'retro8bit']); expect(fs.existsSync('public')).toBe(false); });
// T36
test("release: package dependencies are exactly the starter's", async () => { const fs = await fsModule(), p = JSON.parse(fs.readFileSync('package.json', 'utf8')); expect(p.dependencies).toEqual({ react: '19.2.8', 'react-dom': '19.2.8' }); expect(p.devDependencies).toEqual({ '@testing-library/jest-dom': '6.9.1', '@testing-library/react': '16.3.0', '@testing-library/user-event': '14.6.1', '@types/react': '19.2.18', '@types/react-dom': '19.2.7', '@vitejs/plugin-react': '5.2.0', jsdom: '27.0.0', typescript: '5.8.3', vite: '7.3.6', vitest: '3.2.4' }); for (const k of ['optionalDependencies', 'peerDependencies', 'bundledDependencies'])
    expect(p).not.toHaveProperty(k); });
// T37
test("release: the production build ships only HTML, JS and CSS within budget, with the notices and no network APIs", async () => {
    const fs = await fsModule(), os = await import(/* @vite-ignore */ ['node', 'os'].join(':')) as {
        tmpdir(): string;
    }, path = await import(/* @vite-ignore */ ['node', 'path'].join(':')) as {
        join(...p: string[]): string;
    }, zlib = await import(/* @vite-ignore */ ['node', 'zlib'].join(':')) as {
        gzipSync(s: string, o: {
            level: number;
        }): {
            length: number;
        };
    }, proc = await import(/* @vite-ignore */ ['node', 'process'].join(':')) as {
        cwd(): string;
        env: Record<string, string | undefined>;
    };
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'glow-w04-')), previous = proc.env.NODE_ENV, root = proc.cwd();
    try {
        proc.env.NODE_ENV = 'production';
        const { build } = await import('vite');
        await build({ configFile: root + '/vite.config.ts', root, mode: 'production', logLevel: 'silent', build: { outDir: tmp, emptyOutDir: true, reportCompressedSize: false } });
        const files = (await filesAt(tmp)).map(p => p.slice(tmp.length + 1)).sort(), jsFiles = files.filter(p => p.endsWith('.js')), cssFiles = files.filter(p => p.endsWith('.css'));
        expect(files).toContain('index.html');
        expect(jsFiles.length).toBeGreaterThanOrEqual(1);
        expect(cssFiles.length).toBeLessThanOrEqual(2);
        files.forEach(p => expect(p === 'index.html' || /^assets\/[^/]+\.(js|css)$/.test(p)).toBe(true));
        const html = fs.readFileSync(tmp + '/index.html', 'utf8');
        expect(html).not.toMatch(/https?:\/\//);
        const refs = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)];
        expect(refs.length).toBeGreaterThan(0);
        refs.forEach(m => { expect(m[1]).toMatch(/^\/assets\//); expect(files).toContain(m[1].slice(1)); });
        const js = jsFiles.map(p => fs.readFileSync(tmp + '/' + p, 'utf8')).join('\n');
        MUSIC_NOTICES.forEach(n => expect(js).toContain(n.text));
        expect(js).not.toMatch(/\b(XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection|importScripts|serviceWorker)\b|data:audio\/|data:image\//);
        const fetches = [...js.matchAll(/\bfetch\(/g)].map(m => m.index!);
        fetches.forEach(i => expect(js.slice(Math.max(0, i - 1000), i)).toContain('modulepreload'));
        const urls = [...new Set(js.match(/https?:\/\/[^\s"'`<>)\\]+/g) ?? [])];
        urls.forEach(u => expect(u.startsWith('http://www.w3.org/') || u.startsWith('https://react.dev/')).toBe(true));
        const gzip = jsFiles.reduce((n, p) => n + zlib.gzipSync(fs.readFileSync(tmp + '/' + p, 'utf8'), { level: 9 }).length, 0), raw = files.reduce((n, p) => n + fs.readFileSync(tmp + '/' + p).length, 0);
        expect(gzip).toBeLessThanOrEqual(122880);
        expect(raw).toBeLessThanOrEqual(524288);
        console.log('W04 release evidence', JSON.stringify({ variant: 'A', files, gzip, raw, urls, fetches }));
    }
    finally {
        if (previous === undefined)
            delete proc.env.NODE_ENV;
        else
            proc.env.NODE_ENV = previous;
        fs.rmSync(tmp, { recursive: true, force: true });
    }
}, 180000);
// T38
test("release: route evidence — the W01 to W03 reports record their gate runs", async () => { const fs = await fsModule(); for (const w of ['W01', 'W02', 'W03']) {
    const p = 'docs/ccfd/' + w + '_report.md';
    expect(fs.existsSync(p)).toBe(true);
    const s = fs.readFileSync(p, 'utf8');
    expect(s).toMatch(/^## \d+\. Gate status/m);
    expect(s).toContain('npx vitest run');
} });
