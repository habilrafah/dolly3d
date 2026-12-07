const STYLE_TAG_ID = "dolly3d-subtitle-styles";

const DEFAULT_TOKENS = {
  textColor: "#F8FAFC",
  accentColor: "#F59E0B",
  accentTextColor: "#0F172A",
  bgColor: "rgba(15, 23, 42, 0.86)",
  mutedColor: "rgba(248, 250, 252, 0.72)",
  borderColor: "rgba(248, 250, 252, 0.16)",
};

function injectSubtitleStyles() {
  if (typeof document === "undefined" || document.getElementById(STYLE_TAG_ID))
    return;

  const style = document.createElement("style");
  style.id = STYLE_TAG_ID;
  style.textContent = `
    .d3d-sub-root {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      pointer-events: none;
      z-index: 30;
      display: flex;
      justify-content: center;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-variant-numeric: tabular-nums;
      -webkit-font-smoothing: antialiased;
    }

    /* Safe-zone geometry: 9:16 portrait clears TikTok/Reels right action bar & bottom caption */
    .d3d-sub-root[data-ratio="9:16"] {
      padding-left: 8%;
      padding-right: 14%;
      bottom: 22%;
    }
    .d3d-sub-root[data-ratio="9:16"][data-mode="punch-1-2"] {
      bottom: 28%;
    }

    /* Safe-zone geometry: 16:9 landscape lower-third */
    .d3d-sub-root[data-ratio="16:9"],
    .d3d-sub-root[data-ratio="1:1"] {
      padding-left: 14%;
      padding-right: 14%;
      bottom: 8%;
    }

    .d3d-sub-box {
      max-width: 100%;
      text-align: center;
      opacity: 0;
    }
    .d3d-sub-box.active {
      opacity: 1;
    }

    /* === MODE: PLAIN === */
    .d3d-sub-root[data-mode="plain"] .d3d-sub-box {
      background: var(--d3d-sub-bg);
      color: var(--d3d-sub-text);
      border: 1px solid var(--d3d-sub-border);
      padding: 12px 22px;
      border-radius: 6px;
      font-weight: 600;
      line-height: 1.35;
      font-size: clamp(18px, 2.2vw, 34px);
    }
    .d3d-sub-root[data-ratio="9:16"][data-mode="plain"] .d3d-sub-box {
      font-size: clamp(20px, 3.4vw, 38px);
      padding: 12px 18px;
    }

    /* === MODE: KARAOKE === */
    .d3d-sub-root[data-mode="karaoke"] .d3d-sub-box {
      background: var(--d3d-sub-bg);
      border: 1px solid var(--d3d-sub-border);
      padding: 12px 20px;
      border-radius: 8px;
      font-weight: 800;
      line-height: 1.32;
      font-size: clamp(22px, 2.8vw, 44px);
      display: inline-flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.22em 0.3em;
    }
    .d3d-sub-root[data-ratio="9:16"][data-mode="karaoke"] .d3d-sub-box {
      font-size: clamp(24px, 4.2vw, 48px);
      padding: 12px 18px;
    }
    .d3d-sub-word {
      display: inline-block;
      color: var(--d3d-sub-muted);
      padding: 2px 6px;
      border-radius: 5px;
    }
    .d3d-sub-word.spoken {
      color: var(--d3d-sub-text);
    }
    .d3d-sub-word.current {
      background: var(--d3d-sub-accent);
      color: var(--d3d-sub-accent-text);
    }

    /* === MODE: PUNCH-1-2 === */
    .d3d-sub-root[data-mode="punch-1-2"] .d3d-sub-box {
      font-weight: 800;
      line-height: 1.15;
      letter-spacing: -0.01em;
      font-size: clamp(28px, 4.6vw, 58px);
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0.24em;
    }
    .d3d-sub-root[data-ratio="9:16"][data-mode="punch-1-2"] .d3d-sub-box {
      font-size: clamp(32px, 5.4vw, 58px);
    }
    .d3d-sub-punch-word {
      display: inline-block;
      color: var(--d3d-sub-text);
      background: var(--d3d-sub-bg);
      padding: 6px 14px;
      border-radius: 6px;
    }
    .d3d-sub-punch-word.emphasis {
      background: var(--d3d-sub-accent);
      color: var(--d3d-sub-accent-text);
      transform: scale(1.1);
    }
  `;
  document.head.appendChild(style);
}

function normalizeWords(rawWords) {
  if (!Array.isArray(rawWords)) return [];
  return rawWords
    .map((w, index) => ({
      index,
      word: String(w.word ?? "").trim(),
      start: Number(w.start) || 0,
      end: Math.max(Number(w.start) || 0, Number(w.end) || 0),
      emphasis: Boolean(w.emphasis),
    }))
    .filter((w) => w.word.length > 0)
    .sort((a, b) => a.start - b.start);
}

function endsClause(word) {
  return /[.!?;,:]$/.test(word);
}

function endsSentence(word) {
  return /[.!?]$/.test(word);
}

/**
 * Prevents stranded 1-word tail chunks in karaoke/plain modes without
 * altering word order or crossing sentence/clause boundaries.
 */
function balanceOrphanChunks(
  chunks,
  { maxGap = 0.65, maxWords = 4, maxChars = 28 } = {},
) {
  if (chunks.length < 2) return chunks;

  const balanced = chunks.map((c) => ({
    start: c.start,
    end: c.end,
    words: [...c.words],
  }));

  for (let i = 1; i < balanced.length; i++) {
    const curr = balanced[i];
    const prev = balanced[i - 1];
    if (!prev || curr.words.length !== 1) continue;

    const prevLast = prev.words[prev.words.length - 1];
    const currFirst = curr.words[0];
    const gap = currFirst.start - prevLast.end;

    if (
      gap > maxGap ||
      endsSentence(prevLast.word) ||
      endsClause(prevLast.word)
    ) {
      continue;
    }

    // 4+1 -> 3+2 (atau 5+1 -> 4+2)
    if (prev.words.length >= 3) {
      const moved = prev.words.pop();
      curr.words.unshift(moved);
      prev.end = prev.words[prev.words.length - 1].end;
      curr.start = curr.words[0].start;
      continue;
    }

    // 2+1 -> 3 jika masih muat dalam batas kata & karakter
    const mergedLen =
      prev.words.reduce((acc, item) => acc + item.word.length, 0) +
      currFirst.word.length +
      prev.words.length;
    if (prev.words.length + 1 <= maxWords && mergedLen <= maxChars) {
      prev.words.push(currFirst);
      prev.end = currFirst.end;
      balanced.splice(i, 1);
      i--;
    }
  }

  return balanced;
}

/**
 * Splits word tokens deterministically while preserving 100% of words in exact order.
 */
function buildChunks(words, mode, ratio) {
  if (words.length === 0 || mode === "none") return [];

  const chunks = [];
  let bucket = [];

  const flush = () => {
    if (bucket.length === 0) return;
    chunks.push({
      start: bucket[0].start,
      end: bucket[bucket.length - 1].end,
      words: bucket,
    });
    bucket = [];
  };

  if (mode === "punch-1-2") {
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const prev = bucket[bucket.length - 1];
      const gap = prev ? w.start - prev.end : 0;
      const combinedLen =
        bucket.reduce((acc, item) => acc + item.word.length, 0) +
        w.word.length +
        bucket.length;

      const shouldBreakBefore =
        bucket.length >= 2 ||
        gap > 0.45 ||
        (bucket.length === 1 &&
          (prev.emphasis || endsClause(prev.word) || combinedLen > 16)) ||
        (bucket.length === 1 && w.emphasis && prev.word.length > 6);

      if (shouldBreakBefore) flush();
      bucket.push(w);
      if (w.emphasis && bucket.length === 1 && w.word.length >= 7) {
        flush();
      } else if (endsSentence(w.word)) {
        flush();
      }
    }
    flush();
    return chunks;
  }

  if (mode === "karaoke") {
    const maxWords = ratio === "9:16" ? 4 : 5;
    const maxChars = ratio === "9:16" ? 28 : 42;

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const prev = bucket[bucket.length - 1];
      const gap = prev ? w.start - prev.end : 0;
      const nextLen =
        bucket.reduce((acc, item) => acc + item.word.length, 0) +
        w.word.length +
        bucket.length;

      if (
        bucket.length > 0 &&
        (bucket.length >= maxWords || nextLen > maxChars || gap > 0.65)
      ) {
        flush();
      }
      bucket.push(w);
      if (endsClause(w.word) && bucket.length >= 2) {
        flush();
      }
    }
    flush();
    return balanceOrphanChunks(chunks, { maxGap: 0.65, maxWords, maxChars });
  }

  // Default: 'plain' (1-2 clean lines)
  const maxCharsPerCue = ratio === "9:16" ? 68 : 112;
  const maxWordsPerCue = ratio === "9:16" ? 10 : 16;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = bucket[bucket.length - 1];
    const gap = prev ? w.start - prev.end : 0;
    const nextLen =
      bucket.reduce((acc, item) => acc + item.word.length, 0) +
      w.word.length +
      bucket.length;

    if (
      bucket.length > 0 &&
      (bucket.length >= maxWordsPerCue ||
        nextLen > maxCharsPerCue ||
        gap > 0.75)
    ) {
      flush();
    }
    bucket.push(w);
    if (endsSentence(w.word)) {
      flush();
    }
  }
  flush();
  return balanceOrphanChunks(chunks, {
    maxGap: 0.75,
    maxWords: maxWordsPerCue,
    maxChars: maxCharsPerCue,
  });
}

/**
 * Deterministic 100%-verbatim subtitle renderer driven purely by timestamp `t`.
 */
export function createSubtitleRenderer({
  container,
  mode = "karaoke",
  transcript = {},
  ratio = "9:16",
  styleTokens = {},
  placement = {},
} = {}) {
  const validModes = new Set(["karaoke", "plain", "punch-1-2", "none"]);
  const activeMode = validModes.has(mode) ? mode : "karaoke";
  const words = normalizeWords(transcript?.words);
  const chunks = buildChunks(words, activeMode, ratio);
  const tokens = { ...DEFAULT_TOKENS, ...styleTokens };

  let rootEl = null;
  let boxEl = null;
  let lastRenderKey = "";

  if (typeof document !== "undefined" && activeMode !== "none") {
    injectSubtitleStyles();
    const host = container || document.getElementById("stage") || document.body;

    rootEl = document.createElement("div");
    rootEl.className = "d3d-sub-root";
    rootEl.dataset.mode = activeMode;
    rootEl.dataset.ratio = ratio;

    rootEl.style.setProperty("--d3d-sub-text", tokens.textColor);
    rootEl.style.setProperty("--d3d-sub-accent", tokens.accentColor);
    rootEl.style.setProperty("--d3d-sub-accent-text", tokens.accentTextColor);
    rootEl.style.setProperty("--d3d-sub-bg", tokens.bgColor);
    rootEl.style.setProperty("--d3d-sub-muted", tokens.mutedColor);
    rootEl.style.setProperty("--d3d-sub-border", tokens.borderColor);

    if (placement.bottom) rootEl.style.bottom = placement.bottom;
    if (placement.paddingLeft) rootEl.style.paddingLeft = placement.paddingLeft;
    if (placement.paddingRight)
      rootEl.style.paddingRight = placement.paddingRight;

    boxEl = document.createElement("div");
    boxEl.className = "d3d-sub-box";
    rootEl.appendChild(boxEl);
    host.appendChild(rootEl);
  }

  function findActiveChunk(t) {
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      const next = chunks[i + 1];
      const upperBound = next
        ? Math.min(c.end + 0.08, next.start)
        : c.end + 0.12;
      if (t >= c.start && (next ? t < upperBound : t <= upperBound)) {
        return { index: i, chunk: c };
      }
    }
    return null;
  }

  function render(t) {
    if (!boxEl || activeMode === "none") return;

    const hit = findActiveChunk(Number(t) || 0);
    if (!hit) {
      if (lastRenderKey !== "empty") {
        boxEl.classList.remove("active");
        boxEl.textContent = "";
        lastRenderKey = "empty";
      }
      return;
    }

    const { index: chunkIdx, chunk } = hit;

    if (activeMode === "plain") {
      const key = `plain:${chunkIdx}`;
      if (lastRenderKey === key) return;
      lastRenderKey = key;
      boxEl.textContent = chunk.words.map((w) => w.word).join(" ");
      boxEl.classList.add("active");
      return;
    }

    if (activeMode === "punch-1-2") {
      const key = `punch:${chunkIdx}`;
      if (lastRenderKey === key) return;
      lastRenderKey = key;
      boxEl.innerHTML = "";
      for (const w of chunk.words) {
        const span = document.createElement("span");
        span.className = w.emphasis
          ? "d3d-sub-punch-word emphasis"
          : "d3d-sub-punch-word";
        span.textContent = w.word;
        boxEl.appendChild(span);
      }
      boxEl.classList.add("active");
      return;
    }

    // Mode: 'karaoke' — keep last spoken word active across micro-gaps inside the same phrase
    let activeWordIdx = -1;
    for (let i = 0; i < chunk.words.length; i++) {
      if (t >= chunk.words[i].start) {
        activeWordIdx = i;
      }
    }

    const key = `karaoke:${chunkIdx}:${activeWordIdx}`;
    if (lastRenderKey === key) return;
    lastRenderKey = key;

    boxEl.innerHTML = "";
    chunk.words.forEach((w, idx) => {
      const span = document.createElement("span");
      let cls = "d3d-sub-word";
      if (idx === activeWordIdx) cls += " current";
      else if (idx < activeWordIdx) cls += " spoken";
      span.className = cls;
      span.textContent = w.word;
      boxEl.appendChild(span);
    });
    boxEl.classList.add("active");
  }

  /**
   * Programmatic verbatim audit consumed by scripts/snap.mjs.
   */
  function getAuditReport() {
    const expectedTokens = words.map((w) => w.word);
    const renderedTokens = chunks.flatMap((c) => c.words.map((w) => w.word));
    const expectedText = expectedTokens.join(" ");
    const renderedText = renderedTokens.join(" ");

    const verbatimMatch =
      activeMode === "none"
        ? true
        : expectedTokens.length === renderedTokens.length &&
          expectedText === renderedText;

    return {
      mode: activeMode,
      ratio,
      chunkCount: chunks.length,
      expectedWordCount: expectedTokens.length,
      renderedWordCount: renderedTokens.length,
      expectedText,
      renderedText,
      verbatimMatch,
    };
  }

  function destroy() {
    rootEl?.remove();
    rootEl = null;
    boxEl = null;
  }

  return {
    mode: activeMode,
    chunks,
    render,
    getAuditReport,
    destroy,
  };
}
