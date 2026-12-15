/**
 * Note Editor Modal Module (`src/features/note-editor`)
 *
 * Phase 1 UI contract:
 * - NoteEditorDialog: Native `<dialog>` opened via `showModal()`, `closedby="any"` + Safari fallback
 * - ColorPickerPopover: Native `popover="auto"` anchored to toolbar button (10 Keep colors)
 * - LabelPickerPopover: Native `popover="auto"` for assigning/creating labels
 * - ConnectToPopover: Single-pointer non-drag alternative (WCAG 2.5.7) to link `depends_on` / `relates_to` / `evolves_into`
 */
export const NOTE_EDITOR_MODULE_ID = 'note-editor' as const;
