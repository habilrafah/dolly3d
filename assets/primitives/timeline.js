import { clamp, segmentProgress } from "./deterministic.js";

/**
 * Fetches and parses a vo-transcript.json file before scene initialization.
 */
export async function loadTranscript(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(
      `[dolly3d:timeline] Failed to load transcript from "${url}" (HTTP ${res.status})`,
    );
  }
  return res.json();
}

/**
 * Deterministic timeline engine driven strictly by absolute time `t`.
 * Bridges vo-transcript.json (beats + word-level timestamps) into Three.js animations.
 */
export function createTimeline(transcript = {}) {
  const rawBeats = Array.isArray(transcript.beats) ? transcript.beats : [];
  const rawWords = Array.isArray(transcript.words) ? transcript.words : [];

  const beats = rawBeats
    .map((b, idx) => {
      const start = Number(b.start) || 0;
      const end = Number(b.end ?? start);
      return {
        id: b.id || `beat-${idx}`,
        start,
        end: Math.max(start, end),
        duration: Math.max(0, end - start),
        label: b.label || "",
      };
    })
    .sort((a, b) => a.start - b.start);

  const beatMap = new Map(beats.map((b) => [b.id, b]));

  const words = rawWords
    .map((w, index) => ({
      index,
      word: String(w.word ?? ""),
      start: Number(w.start) || 0,
      end: Math.max(Number(w.start) || 0, Number(w.end) || 0),
      emphasis: Boolean(w.emphasis),
    }))
    .sort((a, b) => a.start - b.start);

  const lastBeatEnd = beats.length > 0 ? beats[beats.length - 1].end : 0;
  const lastWordEnd = words.length > 0 ? words[words.length - 1].end : 0;
  const duration =
    Number(transcript.duration) || Math.max(lastBeatEnd, lastWordEnd, 10);
  const fps = Number(transcript.fps) || 30;
  const audio = transcript.audio || null;

  function getBeat(id) {
    const beat = beatMap.get(id);
    if (!beat) {
      const available = beats.map((b) => b.id).join(", ") || "(none)";
      throw new Error(
        `[dolly3d:timeline] Unknown beat "${id}". Available beats: ${available}`,
      );
    }
    return beat;
  }

  /**
   * Returns normalized [0, 1] progress for a named beat at time `t`.
   * Optional `offset` (seconds after beat start) and `duration` (custom sub-window).
   */
  function beatProgress(t, id, { offset = 0, duration: customDuration } = {}) {
    const beat = getBeat(id);
    const start = beat.start + offset;
    const span = customDuration ?? Math.max(0.0001, beat.duration - offset);
    return segmentProgress(t, start, span);
  }

  function inBeat(t, id) {
    const beat = getBeat(id);
    return t >= beat.start && t <= beat.end;
  }

  function activeBeat(t) {
    const clamped = clamp(t, 0, duration);
    for (let i = 0; i < beats.length; i++) {
      const b = beats[i];
      const isLast = i === beats.length - 1;
      if (clamped >= b.start && (isLast ? clamped <= b.end : clamped < b.end)) {
        return b;
      }
    }
    return null;
  }

  /**
   * Returns the exact spoken word object active at timestamp `t`, or null during silence.
   */
  function activeWord(t) {
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (t >= w.start && t <= w.end) {
        return w;
      }
    }
    return null;
  }

  /**
   * Finds the timestamp (start) of a specific spoken word by index or case-insensitive text
   * so props or SFX can trigger on an exact keyword.
   */
  function wordStart(indexOrText, occurrence = 0) {
    if (typeof indexOrText === "number") {
      return words[indexOrText]?.start ?? 0;
    }
    const needle = String(indexOrText).trim().toLowerCase();
    let seen = 0;
    for (const w of words) {
      const clean = w.word.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
      if (clean === needle) {
        if (seen === occurrence) return w.start;
        seen++;
      }
    }
    return 0;
  }

  /**
   * Returns the full verbatim text joined from word tokens (used for QA verification in v0.2.1).
   */
  function getVerbatimText() {
    return words
      .map((w) => w.word)
      .join(" ")
      .trim();
  }

  return {
    duration,
    fps,
    audio,
    beats,
    words,
    getBeat,
    beatProgress,
    inBeat,
    activeBeat,
    activeWord,
    wordStart,
    getVerbatimText,
  };
}
