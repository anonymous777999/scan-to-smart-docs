
The user wants to make DocSnap more attractive and powerful for both technical and non-technical users. Looking at the current state: there's an UploadZone, ProcessingView, ResultsView, basic language selector, and Excel/PDF export. The QuickAction buttons (Camera/Gallery/Batch) are non-functional decoration.

Let me propose focused, high-impact improvements that benefit both audiences.

## Plan: Make DocSnap Delightful & Powerful

### 1. First-run Onboarding & Empty State Polish (non-technical wins)
- Add a 3-step interactive tour on first visit to `/app` (using a lightweight overlay): "Upload → AI Extracts → Download". Stored in localStorage.
- Replace the static "10+ languages / Tables / Handwriting" chips with an animated rotating example showing real before/after previews (image thumbnail → table) so users instantly understand value.
- Add a "Try a sample document" button so users can experience the full flow without uploading anything.

### 2. Make Quick Actions Actually Work (power + simplicity)
- **Camera**: Wire to `@capacitor/camera` on native, `<input capture="environment">` on web, so users can snap a doc instantly.
- **Gallery**: Trigger the existing file picker.
- **Batch**: Enable multi-file selection + sequential processing with a queue UI showing per-file status.

### 3. Smart Document Type Presets (helps non-technical users)
- Add a horizontal chip selector above upload: "Auto", "Invoice", "Receipt", "Handwritten Notes", "Table/Spreadsheet", "ID Card", "Business Card".
- Pass preset to the edge function as a hint to improve extraction quality and structure output appropriately (e.g., invoice → line items + totals).

### 4. Editable Results (power users)
- Make the extracted table inline-editable in `ResultsView` (click any cell to fix OCR mistakes before exporting).
- Add "Add row / Add column / Delete row" controls.
- Add a "Copy as CSV" / "Copy as Markdown" button alongside Excel/PDF.

### 5. Conversion History Dashboard
- New `/history` route showing past conversions (already stored in `conversions` table) with thumbnail, date, status, and re-download buttons.
- Add a search + filter by document type / language.
- Link from AppHeader.

### 6. Polish & Micro-interactions
- Add a subtle animated gradient background on the hero idle state.
- Confetti burst on successful conversion.
- Skeleton loaders instead of abrupt state swaps.
- Keyboard shortcuts (`U` upload, `D` download Excel, `?` help) — visible in a small "?" tooltip for power users, invisible to others.
- Add tooltips on all icon buttons.

### 7. Trust & Help
- Small "How it works" expandable card under the upload zone (collapsed by default) with 3 plain-language steps.
- Add error recovery: if extraction fails, show "Retry" + "Try a different language" instead of just a toast.

```text
Suggested rollout phases (pick what to implement):
┌─────────────────────────────────────────────┐
│ Phase A (biggest UX impact, ~1 pass)        │
│  • Document type presets                    │
│  • Working Camera/Gallery/Batch             │
│  • Editable results table + Copy CSV/MD     │
│  • Sample document button                   │
├─────────────────────────────────────────────┤
│ Phase B (retention & trust)                 │
│  • Conversion history page                  │
│  • First-run onboarding tour                │
│  • Error recovery UI                        │
├─────────────────────────────────────────────┤
│ Phase C (delight)                           │
│  • Confetti, animated hero bg               │
│  • Keyboard shortcuts + help overlay        │
└─────────────────────────────────────────────┘
```

### Technical notes
- Editable table: use `contentEditable` on `<td>` with controlled state synced into `extractedData.rows`.
- Sample doc: ship a tiny bundled image in `/public/samples/` and run it through the same pipeline.
- Batch queue: extend `Index.tsx` state to `files: QueueItem[]` with per-item progress.
- Onboarding: simple custom overlay (no extra dep), or `react-joyride` if user prefers.
- Confetti: `canvas-confetti` (~3kb).
- Camera on native: `@capacitor/camera` (already part of Capacitor stack).

### Question for you
Which phase(s) should I implement now? I recommend **Phase A** as it gives the most immediate "wow" for both audiences without bloating scope.

<lov-actions>
<lov-suggestion message="Implement Phase A: document type presets, working Camera/Gallery/Batch buttons, editable results table with Copy CSV/Markdown, and a 'Try sample document' button.">Build Phase A (recommended)</lov-suggestion>
<lov-suggestion message="Implement all three phases (A, B, and C) in one go for the full upgrade.">Build all phases</lov-suggestion>
<lov-suggestion message="Just build the conversion history dashboard at /history with thumbnails, search, and re-download.">Just history page</lov-suggestion>
<lov-suggestion message="Just add the editable results table and Copy as CSV/Markdown buttons.">Just editable results</lov-suggestion>
<lov-suggestion message="Add a first-run onboarding tour and a 'Try sample document' button only.">Just onboarding + sample</lov-suggestion>
</lov-actions>
