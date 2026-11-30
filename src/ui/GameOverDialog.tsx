import { useId, useRef } from 'react';
import { useDialogFocus } from './useDialogFocus';
export function GameOverDialog(props: {
    score: number;
    best: number;
    newBest: boolean;
    onRestart(): void;
}) {
    const ref = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), id = useId();
    useDialogFocus(ref, { initialFocus: button });
    return <div ref={ref} className="overlay panel" role="dialog" aria-modal="true" aria-labelledby={id}><h2 id={id}>Game Over</h2><p>Final score: {props.score}</p><p>Best: {props.best}</p>{props.newBest && <p className="success">New best!</p>}<button className="primary" ref={button} onClick={props.onRestart}>Restart</button></div>;
}
