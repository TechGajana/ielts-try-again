'use client';

import { useEffect, useState } from 'react';

export default function StudentProtection() {
  const [isHidden, setIsHidden] = useState(false);
  const [captureBlocked, setCaptureBlocked] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('student-protected');

    function preventCaptureShortcut(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      const captureShortcut =
        key === 'printscreen' ||
        ((event.metaKey || event.ctrlKey) && event.shiftKey && ['3', '4', '5', 's'].includes(key)) ||
        (event.altKey && key === 'printscreen') ||
        ((event.ctrlKey || event.metaKey) && ['p', 's', 'u'].includes(key));

      if (captureShortcut) {
        event.preventDefault();
        event.stopPropagation();
        setCaptureBlocked(true);
        window.dispatchEvent(new CustomEvent('student-capture-attempt'));
      }
    }

    function preventContextMenu(event: MouseEvent) {
      event.preventDefault();
    }

    function preventDrag(event: DragEvent) {
      event.preventDefault();
    }

    function preventClipboard(event: ClipboardEvent) {
      event.preventDefault();
    }

    function handleVisibilityChange() {
      setIsHidden(document.hidden);
      if (document.hidden) {
        window.dispatchEvent(new CustomEvent('student-tab-hidden'));
      }
    }

    function preventBeforePrint(event: Event) {
      event.preventDefault();
    }

    document.addEventListener('keydown', preventCaptureShortcut, true);
    document.addEventListener('contextmenu', preventContextMenu, true);
    document.addEventListener('dragstart', preventDrag, true);
    document.addEventListener('copy', preventClipboard, true);
    document.addEventListener('cut', preventClipboard, true);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeprint', preventBeforePrint);

    return () => {
      root.classList.remove('student-protected');
      document.removeEventListener('keydown', preventCaptureShortcut, true);
      document.removeEventListener('contextmenu', preventContextMenu, true);
      document.removeEventListener('dragstart', preventDrag, true);
      document.removeEventListener('copy', preventClipboard, true);
      document.removeEventListener('cut', preventClipboard, true);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeprint', preventBeforePrint);
    };
  }, []);

  if (!isHidden && !captureBlocked) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950 px-6 text-center text-white"
      role="alert"
    >
      <div className="max-w-md">
        <p className="text-lg font-semibold">
          {captureBlocked ? 'Screenshot attempt detected' : 'Student test blocked'}
        </p>
        <p className="mt-2 text-sm text-white/80">
          {captureBlocked
            ? 'This page is blocked. Reloading or using developer tools will not remove this warning.'
            : 'Return to this tab to continue the test.'}
        </p>
      </div>
    </div>
  );
}
