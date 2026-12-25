# Twistwell

Twistwell writes stories and novels told in the first person ("I"), built around a strong hook, clear character dynamics, chapter cliffhangers and a fair twist. Every chapter has a number and a title, and the result is laid out like a real book with a cover. You can export it to Word or paste it into Google Docs with the layout intact.

## Language

Every story is written in English. "Make it mine" also accepts text in another language and translates it. Stories saved earlier in another language still open and continue in that language.

## Story craft

Every plan and chapter follows eight rules: a strong opening, clear storytelling, real characters, conflict and tension, emotions and reactions, progression, pacing, and a strong ending. You choose the pace (fast, balanced, slow burn) and the ending (cliffhanger by default, or closed). "Check the story" scores a finished story on those eight points, with one concrete fix for each.

### Keeping readers hooked

- **Promises to the reader**: the plan lists the questions readers wait to see answered, with the chapter where each opens and pays off. After each chapter the app notes which were answered, and the next chapter keeps the others moving.
- **Varied cliffhangers**: each chapter ends on a named kind (revelation, danger, choice, arrival, lie, reversal, temptation, loss). If two in a row match, the plan is corrected before writing.
- **Natural edit** (on by default): each finished chapter is reread, and only stiff dialogue, repetition, flat rhythm and over-explained emotion are replaced. This adds one request per 3,000 words.

### Truth Mode

An honest review and edit of one chapter (pasted, imported or taken from History), up to 10,000 words. It returns scores with reasons on ten checks, the complete edited chapter, a report of the changes, continuity problems and questions for the author, and the real word count with platform notes.

- The plot, characters, names and relationships are off limits to the edit. The page warns if a name disappears or appears, if the length moves a lot, or if the comparison finds a changed story detail.
- The original is always kept. A chapter from History is replaced only when you press "Use this version in my story", and it can be put back.
- Each chapter takes three requests, plus one per extra 2,500 words. A stopped review can be continued.

### Listen

"Listen" reads a chapter aloud with the voices of the browser or device (free, no request to the writer model). The paragraph being read is highlighted; click another to jump there. Speed goes from 0.8× to 2×. "Mark to fix" keeps a passage with the story, and the marked list can be copied. It also reads the edited chapter in Truth Mode.

The claude.ai page also has two narrator voices, John and Kristin, that run on the listener's device. They are Piper voices made from public domain recordings (`en_US-john-medium`, `en_US-kristin-medium`), halved in size with `voices/shrink.py`, with `voices/worker.js`, `phonemizer` and `onnxruntime-web` next to them in a `voice/` folder. The files are too heavy for this repository, so the Netlify copy uses the device's voices.

## How it works

- `public/` holds the website: `index.html` is the app and `shim.js` connects it to the server.
- `netlify/edge-functions/write.js` sends writing requests to the Anthropic API and streams the text back. The API key stays on Netlify and never reaches the browser.
- "Make it mine": paste or import a story (.txt, .md, .docx) and it is rewritten as the narrator's own first-person story, with every pronoun and verb fixed.
- History is saved in each visitor's own browser.

## Settings (Netlify → Site configuration → Environment variables)

| Variable | Required | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes | Your key from console.anthropic.com |
| `ACCESS_CODE` | no | If set, visitors must enter this code before writing |
| `RATE_LIMIT_PER_HOUR` | no | Requests allowed per visitor per hour (default 120) |
| `MODEL_QUICK`, `MODEL_DEFAULT`, `MODEL_COMPLEX` | no | Override the Claude models used |

After you change a variable, redeploy (Deploys → Trigger deploy) so the change takes effect.

**Set a monthly spending limit** in the Anthropic console (Settings → Limits). That is the real protection against unexpected costs on a public site.
