# Build plan and checklist

## Goal

Create a private, local-first placement test that uses every vocabulary record in the supplied American Oxford 3000 PDF, saves learner progress, and supports repeat review from an exported file.

## Checklist

- [x] Inspect the supplied PDF and identify its four-column table structure.
- [x] Extract and cross-check all 3,003 printable records, including wrapped labels and senses.
- [x] Bundle the word data with stable IDs for portable progress files.
- [x] Build a randomized one-word-at-a-time test with “I know” and “Don't know”.
- [x] Save each answer in browser local storage and support resuming an unfinished session.
- [x] Show known and remaining totals at completion.
- [x] Export a progress JSON file with dates, history, known words, and missed words.
- [x] Import a progress file and start a review of missed words.
- [x] Download the missed words as a plain-text list.
- [x] Restyle the experience as an original, friendly blue learning game.
- [x] Add Back to undo the last answer, including from the results screen.
- [x] Guard rapid duplicate clicks, duplicate completion, keyboard input while hidden, imports, and cross-tab storage conflicts.
- [x] Keep each code file below 150 lines.
- [x] Check JavaScript syntax, HTML-to-JavaScript element references, CSS brace balance, and dataset IDs.

## Data note

The supplied file uses the Oxford 3000 title, while its printed list resolves to 3,003 vocabulary records after combining wrapped PDF lines. All 3,003 records are retained so no printed entry is lost.
