# Sing it, Read it!

A small, touch-first English reading practice site for a child and a grown-up. Open the reader and drag the smiling sun under **sunset**, or select **Sounds** to start with the letters and pairs. The adult leads the tune. The audio examples are spoken.

## Try it locally

The site is static. No packages, API keys, accounts or build step are required. From the repository root run `python3 -m http.server 8000 --directory dist` and visit [the local reader](http://localhost:8000). Use an HTTP server so browser modules and audio requests work. To deploy elsewhere, serve the contents of `dist/` at any path over HTTPS.

Run `node --test` from the root with Node 20 or later to check the lessons, recordings, reveal positions and independent reading sets.

## Reading together

- **Sounds** — Tap each letter or team, then open **Try pairs**. Follow the short vowel in the example underneath. The fragments are starts of spoken words, so the “be” of “bed” keeps its short vowel.
- **Blend** — Slide slowly, tap a colored part, or use the arrow keys, Home and End on the slider. Join the sounds with your own voice. **Hear word** plays the complete example.
- **Read** — Read the plain words in any order. Each set includes a new word built out of practiced parts, followed by a question. **Show parts** and **Hear word** are optional.
- **Lessons** — Choose any of 11 sets, two shared stories, or the printable [workbook](dist/workbook.pdf).
- **Grown-ups** — Try the optional cover over upcoming letters or silence the automatic sound cues. The only data saved by the reader are these two local preferences. No microphone, analytics, external fonts or third-party audio requests.

## Extending the word set

Edit `dist/lessons.js`. A dot separates beats and a slash follows the first two sounds of a warm-up part. Keep the letter teams in `dist/model.js` together. Add a sound, part and whole-word MP3 where needed under `dist/media/`, update `dist/recorded.js` and run the tests. The print version is a separate PDF.

## Credits and limits

The original meadow illustration is AI-generated. Pronunciation cues are edited AI speech made with OpenAI Sound. Short isolated consonants can be hard to hear in isolation. Model them using the anchor words, and allow for your own accent. The clips are listening cues, with no grading or speech recognition. The app plays existing recordings through the Web Audio API. Nunito is bundled under the [SIL Open Font License](dist/fonts/OFL.txt).
