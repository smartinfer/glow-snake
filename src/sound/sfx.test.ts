import { SFX } from './sfx';
// T11
test("sfx: five distinct, short, gentle synthesized effects with the frozen shapes", () => {
    expect(Object.keys(SFX).sort()).toEqual(['eat', 'lifeLost', 'extraLife', 'respawn', 'gameOver'].sort());
    for (const notes of Object.values(SFX)) {
        expect(notes.length).toBeGreaterThanOrEqual(1);
        expect(notes.length).toBeLessThanOrEqual(8);
        expect(Math.max(...notes.map(n => n.at + n.dur))).toBeLessThanOrEqual(1.2);
        for (const n of notes) {
            expect(n.at).toBeGreaterThanOrEqual(0);
            expect(n.dur).toBeGreaterThan(0);
            expect(n.dur).toBeLessThanOrEqual(.6);
            expect(n.gain).toBeGreaterThan(0);
            expect(n.gain).toBeLessThanOrEqual(.6);
            expect(n.wave === 'noise').toBe(n.from === 0 && n.to === 0);
            if (n.wave !== 'noise')
                for (const f of [n.from, n.to]) {
                    expect(f).toBeGreaterThanOrEqual(40);
                    expect(f).toBeLessThanOrEqual(2500);
                }
        }
    }
    expect(SFX.eat).toHaveLength(1);
    expect(SFX.eat[0].to).toBeGreaterThan(SFX.eat[0].from);
    expect(SFX.eat[0].at + SFX.eat[0].dur).toBeLessThanOrEqual(.2);
    expect(SFX.lifeLost[0].from).toBeLessThanOrEqual(220);
    expect(SFX.lifeLost[0].from).toBeGreaterThan(0);
    expect(SFX.lifeLost[0].to).toBeLessThan(SFX.lifeLost[0].from);
    expect(SFX.extraLife.length).toBeGreaterThanOrEqual(3);
    expect(SFX.respawn.length).toBeGreaterThanOrEqual(2);
    SFX.respawn.forEach(n => expect(n.from).toBeGreaterThanOrEqual(600));
    expect(SFX.gameOver.length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...SFX.gameOver.map(n => n.at + n.dur))).toBeGreaterThanOrEqual(.5);
    for (const kind of ['extraLife', 'gameOver'] as const)
        SFX[kind].slice(1).forEach((n, i) => { expect(n.at).toBeGreaterThan(SFX[kind][i].at); expect(n.from).toBeGreaterThan(0); if (kind === 'extraLife')
            expect(n.from).toBeGreaterThan(SFX[kind][i].from);
        else
            expect(n.from).toBeLessThan(SFX[kind][i].from); });
    expect(new Set(Object.values(SFX).map(n => JSON.stringify(n))).size).toBe(5);
});
