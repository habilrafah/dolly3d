# Core: Verbatim Subtitles & Opt-In Text Overlays

All spoken subtitles and optional editorial text in `dolly3d` must follow strict verbatim fidelity, platform safe-zone discipline, and explicit user opt-in approval.

## 1. 100% Verbatim VO Rule (Zero Omissions)

- **Single Source of Truth:** Subtitles must always be driven directly by `vo-transcript.json` (`transcript.words`) via `createSubtitleRenderer()` from `/assets/primitives/index.js`.
- **Forbidden Shortcut:** Never rewrite, summarize, paraphrase, or shorten spoken narration into manual `CAPTIONS = [...]` arrays when a VO transcript is present. Not a single spoken word may be dropped or altered.
- **Keyword Emphasis Only:** In `punch-1-2` mode, the agent may only add `"emphasis": true` flags onto existing word tokens from `vo-transcript.json`—never insert, delete, or reword spoken text.
- **Automated QA Gate:** Pass the `subtitleRenderer` instance into `mountDollyRuntime({ ..., subtitles })`. `scripts/snap.mjs` verifies `verbatimMatch === true` and fails QA if even one word is missing or mismatched.

## 2. Three Deterministic Subtitle Modes

All modes render inside `renderFrame(t)` via `subtitles.render(t)`, use `Plus Jakarta Sans` with `tabular-nums`, and inherit accent/background color tokens from the single active Style Pack:

| Mode        | Behavior                                                                                                                             | Best For                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `karaoke`   | Displays 3–5 words per phrase. The actively spoken word highlights in the style accent block while surrounding words stay legible.   | Storytelling, diorama explainers, mid-paced Reels/TikTok.        |
| `plain`     | Clean 1–2 line subtitle strip (~38 chars/line in `9:16`, ~60 chars/line in `16:9`) on a crisp solid backing strip.                   | Landscape `16:9` explainers or visually dense scenes.            |
| `punch-1-2` | Rapid 1–2 word chunks synced tightly to speech rhythm. Words marked `emphasis: true` receive accent color and `1.1x` scale emphasis. | High-tempo hooks, vertical shorts, quick facts.                  |
| `none`      | Disables subtitle rendering completely.                                                                                              | Silent visual-only demos or external post-production captioning. |

- **Automatic Orphan-Word Balancing:** `karaoke` and `plain` automatically rebalance stranded 1-word tail chunks (e.g., `4 + 1` becomes `3 + 2`) without crossing clause/sentence boundaries or altering a single spoken word. `punch-1-2` preserves intentional 1-word hits.

### Passing Style Tokens (Zero Style Bleeding)

Always match `styleTokens` to the active Style Pack palette:

- `diorama-toy`: `{ bgColor: 'rgba(38, 30, 24, 0.88)', textColor: '#FAF5EE', accentColor: '#E07A47', accentTextColor: '#FFFDF9' }`
- `voxel-craft`: `{ bgColor: 'rgba(18, 24, 38, 0.90)', textColor: '#F1F5F9', accentColor: '#38BDF8', accentTextColor: '#0F172A' }`
- `toon-explainer`: `{ bgColor: '#111827', textColor: '#FFFFFF', accentColor: '#FACC15', accentTextColor: '#111827' }`

## 3. Placement & Type Scale Standards

- **`9:16` Vertical (TikTok / Reels / Shorts):**
  - Default subtitle bottom: `22%` (`plain` / `karaoke`) or `28%` (`punch-1-2`).
  - Horizontal margins: `left: 8%`, `right: 14%` (clears right-side Like/Comment/Share buttons).
- **`16:9` Landscape (YouTube / Web):**
  - Centered lower-third at `bottom: 8%`, horizontal side margins `14%` (max width `72%`).
- **Reference Type Scale (`1080p` baseline):**
  - `plain`: `28–34px` (`16:9`) / `34–38px` (`9:16`), weight `600`, line-height `1.35`.
  - `karaoke`: `36–44px` (`16:9`) / `42–48px` (`9:16`), weight `800`.
  - `punch-1-2`: `48–58px`, weight `800`.

## 4. Optional Editorial Text Overlays (Opt-In Only — Never Automatic)

Titles, episode badges, object explanation callouts, and numeric counters are **strictly opt-in**.

### Clean Default Rule

- If the user does **not** request titles, episode badges, or object callouts, render **zero** extra text overlays—only the approved subtitle layer (if VO is present).
- Never auto-insert decorative `EPISODE 01` badges, watermarks, or unsolicited explanation labels.

### Mandatory Stage B (`Style Brief`) Approval Gate

Before generating scene code, the agent must include a **Subtitle & Text Overlay Plan** inside Stage B and wait for explicit user approval:

1. **Subtitle Mode:** Proposed mode (`karaoke`, `plain`, `punch-1-2`, or `none`).
2. **Emphasis Words (if `punch-1-2`):** Exact list of VO words proposed for `emphasis: true`.
3. **Optional Text Overlays (only if requested or proposed):** Exact copy, element type (`title`, `badge`, `object-callout`, `counter`), screen/3D placement, and visible timestamp range.

### Layout Rules for Approved Extra Text

- **Titles / Episode Badges:** Place in top-left safe zone (`top >= 12%` in `9:16`, `top >= 7%` in `16:9`) or use a brief `1.5–2.5s` opening title card.
- **Object Callout Explanations:** Anchor to 3D coordinates via 3D-to-2D projection, cap at **2–3 simultaneous active labels**, place in clear negative space away from the hero center, and never allow overlap with the subtitle zone.
- **Counters / Metrics:** Always apply `font-variant-numeric: tabular-nums` so digits never jitter horizontally.
