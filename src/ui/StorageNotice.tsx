export const STORAGE_NOTICE_TEXT = 'Saving is not connected yet: your best score and sound settings are kept only while this page is open.';
export function StorageNotice() { return <p className="storage-notice" role="note">{STORAGE_NOTICE_TEXT}</p>; }
