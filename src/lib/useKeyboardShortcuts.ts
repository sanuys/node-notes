import { useEffect, useRef } from 'react';
import type { WorkspaceView } from '../types/note.ts';

export interface KeyboardShortcutsHandlers {
  onCreateNote: () => void;
  onSwitchView: (view: WorkspaceView) => void;
  onFocusSearch: () => void;
  onOpenShortcuts: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

/**
 * Returns true when keyboard events originate inside an editable form control
 * or contentEditable surface so single-key shortcuts do not hijack typing.
 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable) {
    return true;
  }
  const tagName = target.tagName;
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true;
  }
  return Boolean(
    target.closest('[contenteditable="true"], [contenteditable=""]'),
  );
}

/**
 * Registers global workspace keyboard shortcuts, automatically skipping events
 * when typing inside editable fields or when a modal <dialog[open]> is active.
 */
export function useKeyboardShortcuts(handlers: KeyboardShortcutsHandlers): void {
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || event.isComposing) {
        return;
      }
      if (isEditableTarget(event.target)) {
        return;
      }
      if (Boolean(document.querySelector('dialog[open]'))) {
        return;
      }

      const key = event.key;
      const lowerKey = key.toLowerCase();
      const hasModifier = event.ctrlKey || event.metaKey;

      if (!hasModifier && !event.altKey) {
        if (lowerKey === 'n') {
          event.preventDefault();
          handlersRef.current.onCreateNote();
          return;
        }
        if (key === '1') {
          handlersRef.current.onSwitchView('keep');
          return;
        }
        if (key === '2') {
          handlersRef.current.onSwitchView('canvas');
          return;
        }
        if (key === '3') {
          handlersRef.current.onSwitchView('workflow');
          return;
        }
        if (key === '/') {
          event.preventDefault();
          handlersRef.current.onFocusSearch();
          return;
        }
        if (key === '?') {
          event.preventDefault();
          handlersRef.current.onOpenShortcuts();
          return;
        }
      }

      if (hasModifier && !event.altKey) {
        if (!event.shiftKey && lowerKey === 'z') {
          event.preventDefault();
          handlersRef.current.onUndo();
          return;
        }
        if (
          (event.shiftKey && lowerKey === 'z') ||
          (event.ctrlKey && !event.metaKey && !event.shiftKey && lowerKey === 'y')
        ) {
          event.preventDefault();
          handlersRef.current.onRedo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
}
