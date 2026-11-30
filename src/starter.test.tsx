import { render, screen, cleanup, fireEvent, act } from '@testing-library/react';
import { App } from './App';
import { ARENA_FALLBACK_TEXT } from './ui/GameCanvas';
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
// T61
test("starter: the app renders its title heading with default wiring", async () => {
    const v = render(<App />);
    expect(screen.getByRole('heading', { name: 'Glow Snake Arcade', level: 1, hidden: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play' })).toBeVisible();
    expect(screen.getByText(ARENA_FALLBACK_TEXT)).toBeVisible();
    v.unmount();
    vi.stubGlobal('requestAnimationFrame', undefined);
    vi.stubGlobal('cancelAnimationFrame', undefined);
    vi.stubGlobal('matchMedia', undefined);
    const staticApp = render(<App />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Play' })); });
    expect(screen.getByText('Score: 0')).toBeVisible();
    expect(screen.getByText('Lives: 3')).toBeVisible();
    expect(screen.getByRole('img', { name: 'Game arena' })).toHaveFocus();
    staticApp.unmount();
});
