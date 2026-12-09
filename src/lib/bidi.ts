/**
 * Lesson text keeps formulas and comparison operators inside left-to-right
 * isolates (U+2066 / U+2069) so a formula reads correctly inside an Arabic
 * sentence. Those characters are invisible on screen but they travel with a
 * copy, and a formula pasted into Excel with one in front of the "=" is stored
 * as text instead of calculating.
 *
 * This strips them from anything the student copies out of the page. It only
 * touches a copy whose selection actually contains them, so ordinary copies
 * keep their formatting.
 */
const ISOLATES = /[\u2066\u2069]/;

export function installCopyCleanup(): void {
  if (typeof document === 'undefined') return;
  document.addEventListener('copy', (event: ClipboardEvent) => {
    const selection = typeof document.getSelection === 'function' ? document.getSelection() : null;
    const text = selection ? selection.toString() : '';
    if (!ISOLATES.test(text)) return;
    if (!event.clipboardData) return;
    event.clipboardData.setData('text/plain', text.replace(/[\u2066\u2069]/g, ''));
    event.preventDefault();
  });
}
