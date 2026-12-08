import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
};

function parseArgs(argv) {
  const args = {
    file: "assets/starter.html",
    out: null,
    ratio: "16:9",
    points: [0, 0.25, 0.5, 0.75, 1],
    debug: false,
    updateState: null,
    query: null,
    verifyTranscript: null,
  };

  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    const next = argv[i + 1];
    if (key === "--file" && next) {
      args.file = next;
      i++;
    } else if (key === "--out" && next) {
      args.out = next;
      i++;
    } else if (key === "--ratio" && next) {
      args.ratio = next;
      i++;
    } else if (key === "--points" && next) {
      args.points = next
        .split(",")
        .map((v) => Number(v.trim()))
        .filter((n) => !Number.isNaN(n));
      i++;
    } else if (key === "--update-state" && next) {
      args.updateState = next;
      i++;
    } else if (key === "--query" && next) {
      args.query = next;
      i++;
    } else if (key === "--verify-transcript" && next) {
      args.verifyTranscript = next;
      i++;
    } else if (key === "--debug") {
      args.debug = true;
    }
  }

  if (!args.out) {
    const parsed = path.parse(args.file);
    const slug =
      parsed.name === "index" && parsed.dir
        ? path.basename(parsed.dir)
        : parsed.name;
    args.out = path.join(".qa-snaps", slug || "scene");
  }

  return args;
}

function getViewport(ratio) {
  if (ratio === "9:16") return { width: 720, height: 1280 };
  if (ratio === "1:1") return { width: 1080, height: 1080 };
  return { width: 1280, height: 720 };
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url, "http://127.0.0.1");
        const safePath = decodeURIComponent(reqUrl.pathname).replace(
          /^\/+/,
          "",
        );
        const fullPath = path.resolve(rootDir, safePath);

        if (!fullPath.startsWith(rootDir)) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }

        const data = await fs.readFile(fullPath);
        const ext = path.extname(fullPath).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end("Not found");
      }
    });

    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

async function patchWorldState(statePath, cameraEnd) {
  if (!cameraEnd) return;
  let state = {};
  try {
    const raw = await fs.readFile(statePath, "utf-8");
    state = JSON.parse(raw);
  } catch {
    state = {
      worldId: "default-world",
      style: "diorama-toy",
      episode: 1,
      zones: [],
      actors: [],
      history: [],
    };
  }
  state.cameraEnd = cameraEnd;
  await fs.mkdir(path.dirname(statePath), { recursive: true });
  await fs.writeFile(statePath, JSON.stringify(state, null, 2) + "\n");
  console.log(`[dolly3d:snap] Updated cameraEnd in ${statePath}`);
}

async function verifyAgainstDiskTranscript(
  transcriptPath,
  subtitleAudit,
  errors,
) {
  const raw = await fs.readFile(transcriptPath, "utf-8");
  const data = JSON.parse(raw);
  const diskWords = Array.isArray(data.words)
    ? data.words
        .map((w) => String(w.word ?? "").trim())
        .filter((w) => w.length > 0)
    : [];
  const diskText = diskWords.join(" ");

  if (!subtitleAudit) {
    errors.push(
      `Subtitle verbatim check FAILED: --verify-transcript was passed, but scene does not expose window.__dolly.getSubtitleAudit().`,
    );
    return;
  }

  if (subtitleAudit.mode === "none") {
    console.log(
      `[dolly3d:snap] Subtitles (none): skipped disk verbatim check (${diskWords.length} VO words in transcript)`,
    );
    return;
  }

  if (subtitleAudit.renderedText !== diskText) {
    errors.push(
      `Subtitle verbatim check FAILED against ${transcriptPath}: rendered ${subtitleAudit.renderedWordCount} words vs ${diskWords.length} words on disk.`,
    );
  }
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  const rootDir = process.cwd();
  const outDir = path.resolve(rootDir, args.out);
  const viewport = getViewport(args.ratio);

  await fs.mkdir(outDir, { recursive: true });
  const { server, port } = await startStaticServer(rootDir);

  const errors = [];
  let browser;

  try {
    browser = await chromium.launch({
      headless: true,
      args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle"],
    });

    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });

    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });
    page.on("pageerror", (err) => {
      errors.push(`pageerror: ${err.message}`);
    });
    page.on("response", (res) => {
      if (res.status() >= 400 && !res.url().endsWith("/favicon.ico")) {
        errors.push(`HTTP ${res.status()}: ${res.url()}`);
      }
    });

    const urlPath = args.file.replace(/\\/g, "/").replace(/^\/+/, "");
    const searchParams = new URLSearchParams(args.query || "");
    searchParams.set("static", "1");
    if (args.debug) searchParams.set("debug", "1");
    const targetUrl = `http://127.0.0.1:${port}/${urlPath}?${searchParams.toString()}`;

    await page.goto(targetUrl, { waitUntil: "load", timeout: 25000 });
    await Promise.race([
      page.evaluate(() => document.fonts.ready),
      new Promise((r) => setTimeout(r, 2000)),
    ]);

    await page
      .waitForFunction(() => Boolean(window.__dolly), { timeout: 15000 })
      .catch(() => {});

    const meta = await page.evaluate(() => {
      if (window.__dolly) {
        return {
          hasApi: true,
          duration: window.__dolly.duration || 10,
          fps: window.__dolly.fps || 30,
          cameraEnd:
            typeof window.__dolly.getCameraEnd === "function"
              ? window.__dolly.getCameraEnd()
              : null,
          subtitleAudit:
            typeof window.__dolly.getSubtitleAudit === "function"
              ? window.__dolly.getSubtitleAudit()
              : null,
        };
      }
      return {
        hasApi: false,
        duration: 10,
        fps: 30,
        cameraEnd: null,
        subtitleAudit: null,
      };
    });

    const captures = [];

    for (let idx = 0; idx < args.points.length; idx++) {
      const p = args.points[idx];
      const timeSec = p <= 1 ? p * meta.duration : Math.min(p, meta.duration);

      await page.evaluate(async (t) => {
        if (window.__dolly && typeof window.__dolly.seek === "function") {
          window.__dolly.seek(t);
        } else {
          window.dispatchEvent(
            new CustomEvent("hf-seek", { detail: { time: t } }),
          );
        }
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
      }, timeSec);

      const filename = `snap-${String(idx).padStart(2, "0")}-${timeSec.toFixed(2)}s.png`;
      const filepath = path.join(outDir, filename);
      await page.screenshot({ path: filepath });

      captures.push({
        index: idx,
        time: Number(timeSec.toFixed(2)),
        file: path.relative(rootDir, filepath).replace(/\\/g, "/"),
      });
      console.log(
        `[dolly3d:snap] Captured ${filename} (t=${timeSec.toFixed(2)}s)`,
      );
    }

    // Verbatim subtitle QA audit (v0.2.1)
    const sub = meta.subtitleAudit;
    if (sub && sub.mode !== "none") {
      if (!sub.verbatimMatch) {
        errors.push(
          `Subtitle verbatim check FAILED (${sub.mode}): rendered ${sub.renderedWordCount}/${sub.expectedWordCount} words.`,
        );
      } else {
        console.log(
          `[dolly3d:snap] Subtitles (${sub.mode}): ${sub.renderedWordCount}/${sub.expectedWordCount} words across ${sub.chunkCount} chunks — 100% verbatim PASS`,
        );
      }
    }

    if (args.verifyTranscript) {
      await verifyAgainstDiskTranscript(
        path.resolve(rootDir, args.verifyTranscript),
        sub,
        errors,
      );
    }

    const report = {
      scene: args.file,
      ratio: args.ratio,
      viewport,
      duration: meta.duration,
      cameraEnd: meta.cameraEnd,
      subtitleAudit: meta.subtitleAudit,
      captures,
      errors,
    };

    await fs.writeFile(
      path.join(outDir, "report.json"),
      JSON.stringify(report, null, 2),
    );

    if (args.updateState) {
      await patchWorldState(
        path.resolve(rootDir, args.updateState),
        meta.cameraEnd,
      );
    }

    if (meta.cameraEnd) {
      console.log(`[dolly3d:snap] cameraEnd=${JSON.stringify(meta.cameraEnd)}`);
    }

    if (errors.length > 0) {
      console.error("\n[dolly3d:snap] QA failed with errors:");
      errors.forEach((e) => console.error(`  - ${e}`));
      process.exitCode = 1;
    } else {
      console.log(
        `[dolly3d:snap] QA complete: ${captures.length} frames in ${args.out}/`,
      );
    }
  } finally {
    if (browser) await browser.close();
    server.closeAllConnections?.();
    server.close();
  }
}

run().catch((err) => {
  console.error("[dolly3d:snap] Fatal error:", err);
  process.exit(1);
});
