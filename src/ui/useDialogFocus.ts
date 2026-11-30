import { useEffect, useRef, type RefObject } from 'react';
export function useDialogFocus(ref: RefObject<HTMLElement | null>, opts: {
    initialFocus?: RefObject<HTMLElement | null>;
    onEscape?: () => void;
}): void {
    const current = useRef(opts);
    current.current = opts;
    useEffect(() => {
        const root = ref.current;
        if (!root)
            return;
        const focusables = () => Array.from(root.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')).filter(el => !el.hasAttribute('disabled'));
        (current.current.initialFocus?.current ?? focusables()[0])?.focus();
        const key = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                current.current.onEscape?.();
            }
            if (e.key === 'Tab') {
                const list = focusables(), i = list.indexOf(root.ownerDocument.activeElement as HTMLElement);
                e.preventDefault();
                list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length]?.focus();
            }
        };
        root.addEventListener('keydown', key);
        return () => root.removeEventListener('keydown', key);
    }, [ref]);
}
