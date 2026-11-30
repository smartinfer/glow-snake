import { useSyncExternalStore } from 'react';
import type { Session, HudSnapshot } from '../app/session';
export function useSession(session: Session): HudSnapshot { return useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot); }
