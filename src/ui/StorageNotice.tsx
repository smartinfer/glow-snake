import type { StoreStatus } from '../storage/store';
export const STORAGE_NOTICE_TEXT = "Saving isn't working in this browser, so your best score and sound settings are kept only while this page is open and may be lost when you reload or close it.";
export function StorageNotice({ status }: { status?: StoreStatus } = {}) { return status === 'saving' ? null : <p className="storage-notice" role="note">{STORAGE_NOTICE_TEXT}</p>; }
