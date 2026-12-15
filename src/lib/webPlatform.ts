/**
 * Browser platform utilities adhering to Modern Web Guidance:
 * - Same-document View Transitions with graceful fallback & programmatic focus routing
 * - Native <dialog> light-dismiss fallback for browsers lacking `closedby="any"` (Safari)
 * - Polite aria-live announcements for drag, move, and connect actions
 */

export function withViewTransition(
  updateDom: () => void,
  focusTargetId?: string,
): void {
  const routeFocus = (): void => {
    if (!focusTargetId) return;
    const target = document.getElementById(focusTargetId);
    if (target instanceof HTMLElement) {
      target.focus();
    }
  };

  if (typeof document.startViewTransition !== 'function') {
    updateDom();
    routeFocus();
    return;
  }

  const transition = document.startViewTransition(() => {
    updateDom();
  });

  transition.finished.finally(() => {
    routeFocus();
  });
}

export function attachDialogLightDismissFallback(
  dialog: HTMLDialogElement,
): () => void {
  if ('closedBy' in HTMLDialogElement.prototype) {
    return () => {};
  }

  const isOutside = (event: PointerEvent): boolean => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  let pressedOutside = false;

  const onPointerDown = (event: PointerEvent): void => {
    pressedOutside = isOutside(event);
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (pressedOutside && isOutside(event)) {
      dialog.close();
    }
    pressedOutside = false;
  };

  dialog.addEventListener('pointerdown', onPointerDown);
  dialog.addEventListener('pointerup', onPointerUp);

  return () => {
    dialog.removeEventListener('pointerdown', onPointerDown);
    dialog.removeEventListener('pointerup', onPointerUp);
  };
}

let announceTimer: ReturnType<typeof setTimeout> | undefined;

export function announceLive(message: string): void {
  const region = document.getElementById('a11y-announcer');
  if (!region) return;

  region.textContent = message;
  if (announceTimer !== undefined) {
    clearTimeout(announceTimer);
  }
  announceTimer = setTimeout(() => {
    region.textContent = '';
    announceTimer = undefined;
  }, 1200);
}
