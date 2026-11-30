import { render, screen, cleanup } from '@testing-library/react';
import { StorageNotice, STORAGE_NOTICE_TEXT } from './StorageNotice';
afterEach(cleanup);
// T24
test("StorageNotice: shown for unavailable, failed and unknown status with the required wording", () => {
    expect(STORAGE_NOTICE_TEXT).toBe("Saving isn't working in this browser, so your best score and sound settings are kept only while this page is open and may be lost when you reload or close it.");
    for (const status of ['unavailable', 'failed', undefined] as const) {
        const view = render(<StorageNotice status={status}/>); const note = screen.getByRole('note');
        expect(note.textContent).toBe(STORAGE_NOTICE_TEXT); expect(note).toHaveClass('storage-notice');
        for (const phrase of ['best score', 'sound settings', "Saving isn't working", 'kept only while this page is open', 'may be lost when you reload or close it']) expect(note.textContent).toContain(phrase);
        expect(note.textContent).not.toMatch(/\bsaved\b/i); view.unmount();
    }
});
// T25
test("StorageNotice: absent while saving works", () => {
    const view = render(<StorageNotice status="saving"/>); expect(view.container).toBeEmptyDOMElement(); expect(screen.queryByRole('note')).toBeNull();
    view.rerender(<StorageNotice status="failed"/>); expect(screen.getByRole('note')).toHaveTextContent(STORAGE_NOTICE_TEXT);
});
