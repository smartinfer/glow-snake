import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Hud } from './Hud';
import { StartOverlay } from './StartOverlay';
import { AudioControls, MUSIC_PREVIEW_TEXT } from './AudioControls';
import { GameOverDialog } from './GameOverDialog';
import { CreditsDialog, GRAPHICS_CREDIT_TEXT } from './CreditsDialog';
import { StorageNotice, STORAGE_NOTICE_TEXT } from './StorageNotice';
import { createSession } from '../app/session';
import { createNullAudio } from '../audio/port';
afterEach(cleanup);
const snapshot = () => createSession({ audio: createNullAudio(), seed: 2026 }).getSnapshot();
const handlers = () => ({ onMode: vi.fn(), onVolume: vi.fn(), onCredits: vi.fn() });
// T46
test("Hud: shows score, lives, best and the shield only from the snapshot", async () => {
    const s = { ...snapshot(), score: 30, lives: 4, best: 30, newBest: true, protectedFor: 1.4 }, h = handlers(), v = render(<Hud snapshot={s} {...h}/>);
    for (const [field, text] of [['score', 'Score: 30'], ['lives', 'Lives: 4'], ['best', 'Best: 30 (new!)'], ['shield', 'Shielded 1.4s']])
        expect(v.container.querySelector(`[data-hud=${field}]`)).toHaveTextContent(text);
    v.rerender(<Hud snapshot={{ ...s, protectedFor: 0, newBest: false }} {...h}/>);
    expect(v.container.querySelector('[data-hud=shield]')).toBeNull();
    expect(v.container.querySelector('[data-hud=best]')?.textContent).toBe('Best: 30');
    expect(screen.getByText('Sound').tagName).toBe('SUMMARY');
    expect(screen.getByRole('button', { name: 'Credits & licences' })).toBeVisible();
});
// T47
test("StartOverlay: title, three instructions, best, audio controls, Credits and focused Play", async () => {
    let resolve!: () => void;
    const play = vi.fn(() => new Promise<void>(r => resolve = r)), h = handlers(), props = { snapshot: snapshot(), best: 0, onPlay: play, ...h }, v = render(<StartOverlay {...props}/>);
    expect(screen.getByRole('dialog', { name: 'Glow Snake Arcade' })).toBeVisible();
    for (const text of ['Steer with your mouse, or arrow keys / WASD', 'Eat glowing food: +10 points and a longer snake', 'Every 30 points earns an extra life', 'Best: — (no best score yet)'])
        expect(screen.getByText(text)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Play' })).toHaveFocus();
    expect(screen.getByRole('group', { name: 'Music' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Credits & licences' })).toBeVisible();
    v.rerender(<StartOverlay {...props} best={40}/>);
    expect(screen.getByText('Best: 40')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    fireEvent.click(screen.getByRole('button', { name: 'Starting…' }));
    expect(play).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
    expect(screen.getByRole('button', { name: 'Play' })).toBeVisible();
});
// T48
test("AudioControls: radios and slider reach their handlers with the preview label", async () => {
    const h = handlers(), v = render(<AudioControls mode="arcade" volume={.6} available={false} {...h}/>);
    expect(screen.getByRole('group', { name: 'Music' })).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Arcade' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Retro 8-bit' })).toBeVisible();
    fireEvent.click(screen.getByRole('radio', { name: 'Ambient' }));
    expect(h.onMode).toHaveBeenCalledWith('ambient');
    const slider = screen.getByRole('slider', { name: 'Volume' });
    for (const [k, val] of [['min', '0'], ['max', '100'], ['step', '5']])
        expect(slider).toHaveAttribute(k, val);
    expect(slider).toHaveValue('60');
    expect(screen.getByText('60%')).toBeVisible();
    fireEvent.change(slider, { target: { value: '65' } });
    expect(h.onVolume).toHaveBeenCalledWith(.65);
    expect(screen.getByText(MUSIC_PREVIEW_TEXT)).toBeVisible();
    expect(v.container.querySelector('input[type=file]')).toBeNull();
});
// T49
test("GameOverDialog: dialog semantics, scores, focus on Restart, focus kept inside", async () => {
    const onRestart = vi.fn(), v = render(<GameOverDialog score={30} best={30} newBest onRestart={onRestart}/>);
    const dialog = screen.getByRole('dialog', { name: 'Game Over' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Final score: 30')).toBeVisible();
    expect(screen.getByText('Best: 30')).toBeVisible();
    expect(screen.getByText('New best!')).toBeVisible();
    const button = screen.getByRole('button', { name: 'Restart' });
    expect(button).toHaveFocus();
    const u = userEvent.setup();
    await u.tab();
    expect(button).toHaveFocus();
    await u.tab({ shift: true });
    expect(button).toHaveFocus();
    await u.keyboard('{Enter}');
    expect(onRestart).toHaveBeenCalledTimes(1);
    expect(dialog.textContent).not.toMatch(/saved/i);
    v.rerender(<GameOverDialog score={30} best={30} newBest={false} onRestart={onRestart}/>);
    expect(screen.queryByText('New best!')).toBeNull();
});
// T50
test("CreditsDialog: graphics line, placeholder music lines, Close and Escape", async () => {
    const onClose = vi.fn();
    render(<CreditsDialog onClose={onClose}/>);
    expect(screen.getByRole('dialog', { name: 'Credits & licences' })).toBeVisible();
    expect(screen.getByText(GRAPHICS_CREDIT_TEXT)).toBeVisible();
    expect(screen.getAllByRole('listitem').map(e => e.textContent)).toEqual(['Energetic arcade', 'Relaxing ambient', 'Retro 8-bit'].map(s => s + ': sample placeholder — track and licence notice not connected yet'));
    const close = screen.getByRole('button', { name: 'Close' });
    expect(close).toHaveFocus();
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(close, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
});
// T51
test("StorageNotice: states the page-only truth", async () => {
    render(<StorageNotice />);
    const note = screen.getByRole('note');
    expect(note.textContent).toBe(STORAGE_NOTICE_TEXT);
    expect(note.textContent).toContain('kept only while this page is open');
    expect(note.textContent).not.toMatch(/\bsaved\b/i);
});
