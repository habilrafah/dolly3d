import { clamp } from "./deterministic.js";

function fmtVec(v) {
  if (!v) return "[0.00, 0.00, 0.00]";
  return `[${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)}]`;
}

/**
 * Wires deterministic HyperFrames timeline control, hf-seek bridge,
 * window.__dolly QA API, interactive browser preview, and D/G debug UI.
 */
export function mountDollyRuntime({
  compositionId = "dolly3d-scene",
  duration = 10,
  fps = 30,
  timeline = null,
  subtitles = null,
  cameraPath = null,
  debugObjects = [],
  renderFrame,
  onResize,
}) {
  const params = new URLSearchParams(window.location.search);
  const isStatic = params.get("static") === "1";
  const isHeadless = Boolean(
    isStatic || navigator.webdriver || window.__hyperframes || window.__hf,
  );

  let isDebug =
    !isHeadless &&
    (params.get("debug") === "1" ||
      window.location.hash.toLowerCase().includes("debug"));
  let showGuides = !isHeadless && params.get("guides") === "1";

  const debugPanel = document.getElementById("debug-panel");
  const debugScrub = document.getElementById("debug-scrub");
  const debugPlayBtn = document.getElementById("debug-play");
  const debugGuidesBtn = document.getElementById("debug-guides");
  const debugTimeLabel = document.getElementById("debug-time");
  const dbgPos = document.getElementById("dbg-pos");
  const dbgTarget = document.getElementById("dbg-target");
  const dbgBeat = document.getElementById("dbg-beat");
  const dbgClock = document.getElementById("dbg-clock");
  const safezoneLayer = document.getElementById("safezone-layer");
  const safezoneTag = document.getElementById("sz-safe-tag");

  if (debugScrub) debugScrub.max = String(duration);

  let previewVoAudio = null;
  if (!isHeadless && timeline?.audio?.vo) {
    previewVoAudio = new Audio(timeline.audio.vo);
    previewVoAudio.preload = "auto";
  }

  let currentTime = 0;
  let isExternalClock = isHeadless;
  let isPlaying = !isHeadless;
  let playOrigin = performance.now();
  let rafId = null;

  function syncSafeZoneMode() {
    if (!safezoneLayer) return;
    const isPortrait = window.innerHeight > window.innerWidth;
    safezoneLayer.dataset.mode = isPortrait ? "portrait" : "landscape";
    if (safezoneTag) {
      safezoneTag.textContent = isPortrait
        ? "9:16 TIKTOK / REELS SAFE ZONE"
        : "16:9 TITLE SAFE ZONE";
    }
  }

  function setGuidesMode(enabled) {
    showGuides = Boolean(enabled);
    syncSafeZoneMode();
    safezoneLayer?.classList.toggle("visible", showGuides);
    debugGuidesBtn?.classList.toggle("active", showGuides);
  }

  function setDebugMode(enabled) {
    isDebug = Boolean(enabled);
    debugPanel?.classList.toggle("visible", isDebug);
    for (const obj of debugObjects) {
      if (obj) obj.visible = isDebug;
    }
  }

  function pausePreviewAudio() {
    if (previewVoAudio && !previewVoAudio.paused) {
      previewVoAudio.pause();
    }
  }

  function stopPreviewLoop(clockSource = "external") {
    isExternalClock = true;
    isPlaying = false;
    pausePreviewAudio();
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (isDebug) {
      if (debugPlayBtn) debugPlayBtn.textContent = "Play";
      if (dbgClock) dbgClock.textContent = clockSource;
    }
  }

  function renderAt(rawTime) {
    const t = clamp(Number(rawTime) || 0, 0, duration);
    currentTime = t;

    const telemetry = renderFrame(t) || {};
    subtitles?.render?.(t);

    if (isDebug) {
      if (debugScrub) debugScrub.value = t.toFixed(2);
      if (debugTimeLabel)
        debugTimeLabel.textContent = `${t.toFixed(2)} / ${duration.toFixed(2)}s`;
      if (dbgPos && telemetry.pos) dbgPos.textContent = fmtVec(telemetry.pos);
      if (dbgTarget && telemetry.target)
        dbgTarget.textContent = fmtVec(telemetry.target);
      if (dbgBeat) dbgBeat.textContent = timeline?.activeBeat?.(t)?.id || "-";
    }
  }

  // GSAP-compatible deterministic timeline controller for HyperFrames (window.__timelines)
  let tlPaused = true;
  const timelineController = {
    id: compositionId,
    duration() {
      return duration;
    },
    totalDuration() {
      return duration;
    },
    time(t) {
      if (t === undefined) return currentTime;
      stopPreviewLoop("hyperframes");
      renderAt(t);
      return timelineController;
    },
    totalTime(t) {
      return timelineController.time(t);
    },
    seek(t) {
      return timelineController.time(t);
    },
    progress(p) {
      if (p === undefined) return duration > 0 ? currentTime / duration : 0;
      return timelineController.time(clamp(Number(p) || 0, 0, 1) * duration);
    },
    totalProgress(p) {
      return timelineController.progress(p);
    },
    pause(t) {
      tlPaused = true;
      stopPreviewLoop("hyperframes");
      if (t !== undefined) renderAt(t);
      return timelineController;
    },
    paused(v) {
      if (v === undefined) return tlPaused;
      tlPaused = Boolean(v);
      return timelineController;
    },
    play(t) {
      tlPaused = false;
      if (t !== undefined) renderAt(t);
      return timelineController;
    },
    invalidate() {
      return timelineController;
    },
    kill() {
      stopPreviewLoop("killed");
      return timelineController;
    },
  };

  window.addEventListener("hf-seek", (event) => {
    stopPreviewLoop("hf-seek");
    renderAt(event?.detail?.time ?? 0);
  });

  window.__dolly = {
    duration,
    fps,
    seek(t) {
      stopPreviewLoop("snap/api");
      renderAt(t);
    },
    getCameraEnd() {
      if (!cameraPath) return { position: [0, 0, 0], target: [0, 0, 0] };
      const pos = cameraPath.getPoint(1);
      const target = cameraPath.getTarget(1);
      return {
        position: [
          Number(pos.x.toFixed(3)),
          Number(pos.y.toFixed(3)),
          Number(pos.z.toFixed(3)),
        ],
        target: [
          Number(target.x.toFixed(3)),
          Number(target.y.toFixed(3)),
          Number(target.z.toFixed(3)),
        ],
      };
    },
    getSubtitleAudit() {
      return typeof subtitles?.getAuditReport === "function"
        ? subtitles.getAuditReport()
        : null;
    },
  };

  function tickPreview(now) {
    if (isExternalClock || !isPlaying) return;
    const elapsed = ((now - playOrigin) / 1000) % duration;
    renderAt(elapsed);
    rafId = requestAnimationFrame(tickPreview);
  }

  debugScrub?.addEventListener("input", () => {
    isPlaying = false;
    isExternalClock = false;
    pausePreviewAudio();
    if (rafId !== null) cancelAnimationFrame(rafId);
    if (debugPlayBtn) debugPlayBtn.textContent = "Play";
    if (dbgClock) dbgClock.textContent = "scrub";
    const seekT = parseFloat(debugScrub.value);
    if (previewVoAudio) previewVoAudio.currentTime = seekT;
    renderAt(seekT);
  });

  debugPlayBtn?.addEventListener("click", () => {
    isExternalClock = false;
    isPlaying = !isPlaying;
    debugPlayBtn.textContent = isPlaying ? "Pause" : "Play";
    if (dbgClock) dbgClock.textContent = isPlaying ? "preview" : "paused";
    if (isPlaying) {
      playOrigin = performance.now() - currentTime * 1000;
      if (previewVoAudio) {
        previewVoAudio.currentTime = currentTime;
        previewVoAudio.play().catch(() => {});
      }
      rafId = requestAnimationFrame(tickPreview);
    } else {
      pausePreviewAudio();
      if (rafId !== null) cancelAnimationFrame(rafId);
    }
  });

  debugGuidesBtn?.addEventListener("click", () => {
    setGuidesMode(!showGuides);
  });

  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === "d") {
      setDebugMode(!isDebug);
      renderAt(currentTime);
    } else if (key === "g") {
      setGuidesMode(!showGuides);
    }
  });

  window.addEventListener("resize", () => {
    onResize?.();
    syncSafeZoneMode();
    renderAt(currentTime);
  });

  setDebugMode(isDebug);
  setGuidesMode(showGuides);
  renderAt(0);

  if (!isExternalClock && isPlaying) {
    playOrigin = performance.now();
    rafId = requestAnimationFrame(tickPreview);
  }

  return {
    timelineController,
    renderAt,
  };
}
