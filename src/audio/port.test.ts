import { createNullAudio, MUSIC_MODES } from './port';
// T29
test("audio: null adapter records calls and is silent", async () => {
    expect(MUSIC_MODES).toEqual(['arcade', 'ambient', 'retro8bit']);
    const a = createNullAudio();
    expect(await a.unlock()).toBe(false);
    expect(a.available()).toBe(false);
    expect(a.outputLevel()).toBe(0);
    a.setMusic('ambient');
    a.setVolume(.4);
    a.playSfx('eat');
    expect(a.calls).toEqual([{ op: 'unlock' }, { op: 'setMusic', mode: 'ambient' }, { op: 'setVolume', volume: .4 }, { op: 'playSfx', kind: 'eat' }]);
});
