# Wordmark — Oxford 3000 placement test

A local-first vocabulary check built with plain HTML, CSS, and JavaScript. The word list is bundled in the root `words.js` file, so the app does not need a server or a package install. Open `index.html` in a modern browser to use it.

## Use it

1. Open `index.html`.
2. Choose **Start placement test** and mark each entry **I know** or **Don't know**.
3. At the end, review the remaining list and download both the progress file and a plain-text missed-word list.
4. Later, open the same app and upload the `wordmark-progress.json` file. It restores the saved progress and starts a review of the words still to learn.

The blue, game-style interface keeps each step simple. Use Back to undo the last answer (including from the results screen), or press 1 for “I know”, 2 for “Don’t know”, and Left Arrow to go back. Fast double-clicks are ignored. Answers save to browser local storage after every choice. The JSON progress file includes stable IDs, known and missed word names, test dates, history, and any unfinished session. Invalid or oversized files are rejected. The app detects conflicting changes from another open tab and avoids overwriting them. Keep that file if you want to move progress to another browser or device. The Google Fonts DM Sans typeface loads when online; the app falls back to local system fonts offline.

## Source note

The supplied PDF is titled “The Oxford 3000 (American English).” Its four-column layout includes wrapped grammatical labels and multiple senses. The bundled list keeps all **3,003 printable vocabulary records** found in the PDF, including separate entries such as `close1` and `close2` (shown as “close” with the grammatical label stored in the data).

The data is stored as a compact one-line JavaScript file so every source entry can be bundled while keeping code files under the requested 150-line limit.
