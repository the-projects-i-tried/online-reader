# Sing it, Read it!

A small, touch-first English reading practice site for a child and a grown-up. Open the reader and drag the smiling sun under **sunset**, or select **Sounds** to start with the letters and pairs. The adult leads the tune. The audio examples are spoken.

## Try it locally

The site is static. No packages, API keys, accounts or build step are required. From the repository root run `python3 -m http.server 8000 --directory dist` and visit [the local reader](http://localhost:8000). Use an HTTP server so browser modules and audio requests work. To deploy elsewhere, serve the contents of `dist/` at any path over HTTPS.

Run `node --test` from the root with Node 20 or later to check the lessons, recordings, reveal positions and independent reading sets.

## Reading together

- **Sounds** — Tap each letter or team, then open **Try pairs**. Follow the short vowel in the example underneath. The fragments are starts of spoken words, so the “be” of “bed” keeps its short vowel.
- **Blend** — Drag the sun from left to right. Slow down to stretch a sound or speed up to join the sounds. A pause holds the sound briefly and then fades. Tap a colored part to hear it separately. Arrow keys on the slider play individual cues. Home and End jump to the beginning and end. **Hear word** plays the complete example.
- **Read** — Read the plain words in any order. Each set includes a new word built out of practiced parts, followed by a question. **Show parts** and **Hear word** are optional.
- **Lessons** — Choose any of 11 sets, two shared stories, or the printable [workbook](dist/workbook.pdf).
- **Grown-ups** — Try the optional cover over upcoming letters or silence the automatic sound cues. The only data saved by the reader are these two local preferences. No microphone, analytics, external fonts or third-party audio requests.

## Extending the word set

Edit `dist/lessons.js`. A dot separates beats and a slash follows the first two sounds of a warm-up part. Keep the letter teams in `dist/model.js` together. Add a sound, part and whole-word MP3 where needed under `dist/media/`, update `dist/recorded.js` and run the tests. For each guided word, add an entry in `dist/timing.js` with its decoded duration and sound boundaries in milliseconds. Follow `spells` for each part separately. Include one extra mark for the end of the final sound. The print version is a separate PDF.

## How the sun works

Each drag plays one spoken recording. The slider maps the printed letters to positions in that recording. The player overlaps short frames of the voice to stretch sustained sounds without lowering their pitch. It moves through stop consonants once and limits the catch-up speed so a fast swipe still plays the sounds in order. An AudioWorklet handles playback where available, with a scheduled Web Audio buffer fallback. All processing happens on the device.

`node --test` also renders slow and fast passes through all guided recordings if FFmpeg is installed. FFmpeg is only used for that extra check.

## Credits and limits

The original meadow illustration is AI-generated. Pronunciation cues are edited AI speech made with OpenAI Sound. Short isolated consonants can be hard to hear in isolation. Model them using the anchor words, and allow for your own accent. The clips are listening cues, with no grading or speech recognition. The app plays existing recordings through the Web Audio API. Nunito is bundled under the [SIL Open Font License](dist/fonts/OFL.txt).
