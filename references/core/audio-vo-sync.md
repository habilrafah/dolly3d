# Core: Voice-Over Sync, Audio Mixing & Export Pipeline

When a scene includes narration (Voice-Over), background music (BGM), or sound effects (SFX), lock all 3D choreography directly to `vo-transcript.json` rather than guessing timestamps.

## 1. Standard Transcript Schema (`vo-transcript.json`)

Store alongside the episode HTML file. Both visual beats (`v0.2.0`) and verbatim subtitles (`v0.2.1`) read from this single source of truth:

```json
{
  "version": "1.0",
  "language": "id",
  "duration": 12.0,
  "fps": 30,
  "audio": {
    "vo": "./audio/ep01-vo.mp3",
    "bgm": "./audio/warm-village.mp3",
    "bgmVolume": 0.16,
    "sfx": [
      {
        "id": "pop-house",
        "src": "./audio/pop.wav",
        "at": 0.45,
        "volume": 0.55
      }
    ]
  },
  "beats": [
    {
      "id": "establishing",
      "start": 0.0,
      "end": 4.0,
      "label": "Wide shot of pond"
    },
    {
      "id": "build-coop",
      "start": 4.0,
      "end": 8.5,
      "label": "Bamboo structure pop-in"
    },
    {
      "id": "ducks-swim",
      "start": 8.5,
      "end": 12.0,
      "label": "Ducks enter & handoff"
    }
  ],
  "words": [
    { "word": "Hari", "start": 0.35, "end": 0.62 },
    { "word": "ini", "start": 0.64, "end": 0.88 },
    { "word": "kita", "start": 0.9, "end": 1.15 },
    { "word": "bangun", "start": 1.18, "end": 1.6, "emphasis": true }
  ]
}
```

Schema Rules

- audio paths: Resolve relative to the vo-transcript.json file directory. Set vo or bgm to null if unused.

- bgmVolume: Keep between 0.10 and 0.22 when Voice-Over is present so speech stays crystal clear.

- sfx[].at: Exact trigger time in seconds (e.g., matching a springPop start or keyword timestamp).

- words[]: Must preserve 100% of spoken words verbatim with non-overlapping monotonic start / end timestamps.

## 2. Beat-Driven Choreography in renderAt(t)

Import createTimeline (and optionally loadTranscript) from assets/primitives/index.js:

```
const timeline = createTimeline(transcriptData);
const DURATION = timeline.duration;

// Inside renderAt(t):
const buildU = timeline.beatProgress(t, 'build-coop', { offset: 0.2, duration: 1.1 });
housePivot.scale.setScalar(Math.max(0.0001, springPop(buildU)));

// Trigger a reveal exactly when a keyword is spoken:
const keywordTime = timeline.wordStart('bangun');
const highlightU = segmentProgress(t, keywordTime, 0.6);
```

- Never hardcode duplicate duration numbers when a transcript is loaded; derive DURATION = timeline.duration.

- Browser Preview Audio: In interactive preview mode, attach <audio> only for user-initiated Play/Pause scrubbing. During hf-seek or static=1 headless capture, mute/pause browser <audio>—final audio mixing is handled deterministically by scripts/render.mjs via FFmpeg.

## 3. One-Command MP4 Export (scripts/render.mjs)

Export finished videos using the unified CLI wrapper instead of assembling HyperFrames + FFmpeg flags manually:

# Visual-only export (16:9 or 9:16)

npm run export -- --file examples/diorama-toy.html --ratio 9:16

# Full export with VO + BGM + SFX from transcript

npm run export -- --file episodes/ep01/index.html --ratio 9:16 --transcript episodes/ep01/vo-transcript.json

# GPU-accelerated high quality export

npm run export -- --file episodes/ep01/index.html --ratio 9:16 --transcript episodes/ep01/vo-transcript.json --gpu --quality delivery

## 4. HyperFrames Root Attributes

Ensure the root stage container in every HTML scene declares explicit HyperFrames metadata matching the target ratio (1920x1080 for 16:9, 1080x1920 for 9:16, 1080x1080 for 1:1) so hyperframes render reads dimensions, FPS, and duration cleanly:

- data-composition-id

- data-width / data-height

- data-fps

- data-duration
