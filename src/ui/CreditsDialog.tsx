import { useId, useRef } from 'react';
import { useDialogFocus } from './useDialogFocus';
import { MUSIC_NOTICES } from '../sound/notices';
export const GRAPHICS_CREDIT_TEXT = 'All graphics are original, drawn in code.';
export function CreditsDialog({ onClose }: {
    onClose(): void;
}) {
    const ref = useRef<HTMLDivElement>(null), close = useRef<HTMLButtonElement>(null), id = useId();
    useDialogFocus(ref, { initialFocus: close, onEscape: onClose });
    return <div ref={ref} className="overlay panel credits" role="dialog" aria-modal="true" aria-labelledby={id}><h2 id={id}>Credits &amp; licences</h2><p>{GRAPHICS_CREDIT_TEXT}</p><ul>{MUSIC_NOTICES.map(n => <li key={n.track}>{n.text}</li>)}</ul><button ref={close} onClick={onClose}>Close</button></div>;
}
