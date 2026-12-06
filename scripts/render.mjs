import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";

const RATIO_TO_RESOLUTION = {
  "16:9": "landscape",
  "9:16": "portrait",
  "1:1": "square",
};

function parseArgs(argv) {
  const args = {
    file: "assets/starter.html",
    ratio: "16:9",
    resolution: null,
    fps: null,
    quality: "looks",
    format: "mp4",
    out: null,
    transcript: null,
    vo: null,
    bgm: null,
    bgmVolume: 0.16,
    gpu: false,
    dryRun: false,
    keepSilent: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    const next = argv[i + 1];
    if (key === "--file" && next) {
      args.file = next;
      i++;
    } else if (key === "--ratio" && next) {
      args.ratio = next;
      i++;
    } else if (key === "--resolution" && next) {
      args.resolution = next;
      i++;
    } else if (key === "--fps" && next) {
      args.fps = Number(next);
      i++;
    } else if (key === "--quality" && next) {
      args.quality = next;
      i++;
    } else if (key === "--format" && next) {
      args.format = next;
      i++;
    } else if ((key === "--out" || key === "-o") && next) {
      args.out = next;
      i++;
    } else if (key === "--transcript" && next) {
      args.transcript = next;
      i++;
    } else if (key === "--vo" && next) {
      args.vo = next;
      i++;
    } else if (key === "--bgm" && next) {
      args.bgm = next;
      i++;
    } else if (key === "--bgm-volume" && next) {
      args.bgmVolume = Number(next);
      i++;
    } else if (key === "--gpu") {
      args.gpu = true;
    } else if (key === "--dry-run") {
      args.dryRun = true;
    } else if (key === "--keep-silent") {
      args.keepSilent = true;
    }
  }

  if (!args.resolution) {
    args.resolution = RATIO_TO_RESOLUTION[args.ratio] || "landscape";
  }

  if (!args.out) {
    const parsed = path.parse(args.file);
    const slug =
      parsed.name === "index" && parsed.dir
        ? path.basename(parsed.dir)
        : parsed.name;
    const ext =
      args.format === "png-sequence" || args.format === "hls"
        ? ""
        : `.${args.format}`;
    args.out = path.join("out", `${slug || "scene"}-${args.resolution}${ext}`);
  }

  return args;
}

function quoteWinArg(arg) {
  if (!/[\s"&|<>^()]/.test(arg)) return arg;
  return `"${arg.replace(/"/g, '\\"')}"`;
}

function runProcess(cmd, cmdArgs, { cwd = process.cwd() } = {}) {
  return new Promise((resolve, reject) => {
    const isWin = process.platform === "win32";
    const child = isWin
      ? spawn([cmd, ...cmdArgs.map(quoteWinArg)].join(" "), {
          cwd,
          stdio: "inherit",
          shell: true,
        })
      : spawn(cmd, cmdArgs, { cwd, stdio: "inherit" });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else
        reject(
          new Error(`Command failed (${code}): ${cmd} ${cmdArgs.join(" ")}`),
        );
    });
  });
}

function captureStdout(cmd, cmdArgs, { cwd = process.cwd() } = {}) {
  return new Promise((resolve, reject) => {
    const isWin = process.platform === "win32";
    const child = isWin
      ? spawn([cmd, ...cmdArgs.map(quoteWinArg)].join(" "), {
          cwd,
          stdio: ["ignore", "pipe", "pipe"],
          shell: true,
        })
      : spawn(cmd, cmdArgs, { cwd, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d.toString()));
    child.stderr.on("data", (d) => (err += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(out.trim());
      else reject(new Error(err.trim() || `Command failed (${code})`));
    });
  });
}

async function resolveAudioPlan(args, rootDir) {
  let transcript = null;
  let baseDir = rootDir;

  if (args.transcript) {
    const fullTranscriptPath = path.resolve(rootDir, args.transcript);
    const raw = await fs.readFile(fullTranscriptPath, "utf-8");
    transcript = JSON.parse(raw);
    baseDir = path.dirname(fullTranscriptPath);
  }

  const audioCfg = transcript?.audio || {};
  const voRaw = args.vo || audioCfg.vo || null;
  const bgmRaw = args.bgm || audioCfg.bgm || null;
  const bgmVolume =
    typeof audioCfg.bgmVolume === "number" && !args.bgm
      ? audioCfg.bgmVolume
      : args.bgmVolume;

  const resolveMedia = (p, fromDir) => {
    if (!p) return null;
    return path.isAbsolute(p) ? p : path.resolve(fromDir, p);
  };

  const voPath = resolveMedia(voRaw, args.vo ? rootDir : baseDir);
  const bgmPath = resolveMedia(bgmRaw, args.bgm ? rootDir : baseDir);
  const sfxList = Array.isArray(audioCfg.sfx)
    ? audioCfg.sfx
        .filter((item) => item && item.src)
        .map((item) => ({
          id: item.id || "sfx",
          src: resolveMedia(item.src, baseDir),
          at: Math.max(0, Number(item.at) || 0),
          volume: typeof item.volume === "number" ? item.volume : 0.65,
        }))
    : [];

  return {
    transcript,
    duration: Number(transcript?.duration) || null,
    fps: args.fps || Number(transcript?.fps) || 30,
    voPath,
    bgmPath,
    bgmVolume,
    sfxList,
    hasAudio: Boolean(voPath || bgmPath || sfxList.length > 0),
  };
}

async function assertFilesExist(paths) {
  for (const p of paths) {
    if (!p) continue;
    try {
      await fs.access(p);
    } catch {
      throw new Error(`[dolly3d:render] Audio file not found: ${p}`);
    }
  }
}

async function probeDuration(videoPath) {
  const out = await captureStdout("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    videoPath,
  ]);
  const parsed = Number(out);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
}

function buildFfmpegArgs({
  videoPath,
  finalOutPath,
  duration,
  voPath,
  bgmPath,
  bgmVolume,
  sfxList,
}) {
  const inputs = ["-y", "-i", videoPath];
  const filterParts = [];
  const mixLabels = [];

  // Deterministic stereo silent bed matching exact video duration
  filterParts.push(
    `anullsrc=channel_layout=stereo:sample_rate=48000,atrim=0:${duration.toFixed(3)},asetpts=PTS-STARTPTS[bed]`,
  );
  mixLabels.push("[bed]");

  let inputIdx = 1;

  if (voPath) {
    inputs.push("-i", voPath);
    filterParts.push(
      `[${inputIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=1.0[vo]`,
    );
    mixLabels.push("[vo]");
    inputIdx++;
  }

  if (bgmPath) {
    inputs.push("-stream_loop", "-1", "-i", bgmPath);
    const fadeStart = Math.max(0, duration - 1.0).toFixed(3);
    filterParts.push(
      `[${inputIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:${duration.toFixed(3)},asetpts=PTS-STARTPTS,volume=${bgmVolume},afade=t=out:st=${fadeStart}:d=1.0[bgm]`,
    );
    mixLabels.push("[bgm]");
    inputIdx++;
  }

  sfxList.forEach((sfx, idx) => {
    inputs.push("-i", sfx.src);
    const delayMs = Math.round(sfx.at * 1000);
    const label = `[sfx${idx}]`;
    filterParts.push(
      `[${inputIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${sfx.volume},adelay=${delayMs}:all=1${label}`,
    );
    mixLabels.push(label);
    inputIdx++;
  });

  filterParts.push(
    `${mixLabels.join("")}amix=inputs=${mixLabels.length}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[aout]`,
  );

  return [
    ...inputs,
    "-filter_complex",
    filterParts.join(";"),
    "-map",
    "0:v:0",
    "-map",
    "[aout]",
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    "-shortest",
    finalOutPath,
  ];
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  const rootDir = process.cwd();
  const compRel = args.file.replace(/\\/g, "/");
  const finalOutPath = path.resolve(rootDir, args.out);

  const audioPlan = await resolveAudioPlan(args, rootDir);
  const needsAudioMux = audioPlan.hasAudio && args.format === "mp4";

  if (needsAudioMux && !args.dryRun) {
    await assertFilesExist([
      audioPlan.voPath,
      audioPlan.bgmPath,
      ...audioPlan.sfxList.map((s) => s.src),
    ]);
  }

  await fs.mkdir(path.dirname(finalOutPath), { recursive: true });

  const parsedOut = path.parse(finalOutPath);
  const videoTargetPath = needsAudioMux
    ? path.join(parsedOut.dir, `${parsedOut.name}.silent${parsedOut.ext}`)
    : finalOutPath;

  const hfArgs = [
    "hyperframes",
    "render",
    "-c",
    compRel,
    "-o",
    path.relative(rootDir, videoTargetPath).replace(/\\/g, "/"),
    "--resolution",
    args.resolution,
    "--fps",
    String(audioPlan.fps),
    "--quality",
    args.quality,
    "--format",
    args.format,
    "--skill",
    "dolly3d",
    "--include-outside-files",
  ];

  if (args.gpu) hfArgs.push("--gpu");

  console.log(`[dolly3d:render] Composition : ${compRel}`);
  console.log(
    `[dolly3d:render] Output      : ${path.relative(rootDir, finalOutPath)}`,
  );
  console.log(
    `[dolly3d:render] Resolution  : ${args.resolution} @ ${audioPlan.fps}fps (${args.quality})`,
  );
  if (needsAudioMux) {
    console.log(
      `[dolly3d:render] Audio Mix   : VO=${audioPlan.voPath ? path.basename(audioPlan.voPath) : "none"}, BGM=${audioPlan.bgmPath ? path.basename(audioPlan.bgmPath) : "none"}, SFX=${audioPlan.sfxList.length}`,
    );
  }

  if (args.dryRun) {
    console.log(`\n[dry-run] npx ${hfArgs.join(" ")}`);
    if (needsAudioMux) {
      const previewFfmpeg = buildFfmpegArgs({
        videoPath: videoTargetPath,
        finalOutPath,
        duration: audioPlan.duration || 10,
        ...audioPlan,
      });
      console.log(`[dry-run] ffmpeg ${previewFfmpeg.join(" ")}`);
    }
    return;
  }

  console.log(
    "\n[dolly3d:render] Step 1/2 — Rendering deterministic video via HyperFrames...",
  );
  await runProcess("npx", hfArgs, { cwd: rootDir });

  if (!needsAudioMux) {
    console.log(
      `\n[dolly3d:render] Done! Exported to ${path.relative(rootDir, finalOutPath)}`,
    );
    return;
  }

  console.log(
    "\n[dolly3d:render] Step 2/2 — Mixing VO / BGM / SFX via FFmpeg...",
  );
  const exactDuration =
    audioPlan.duration || (await probeDuration(videoTargetPath));
  const ffmpegArgs = buildFfmpegArgs({
    videoPath: videoTargetPath,
    finalOutPath,
    duration: exactDuration,
    voPath: audioPlan.voPath,
    bgmPath: audioPlan.bgmPath,
    bgmVolume: audioPlan.bgmVolume,
    sfxList: audioPlan.sfxList,
  });

  await runProcess("ffmpeg", ffmpegArgs, { cwd: rootDir });

  if (!args.keepSilent) {
    await fs.unlink(videoTargetPath).catch(() => {});
  }

  console.log(
    `\n[dolly3d:render] Done! Final MP4 with audio saved to ${path.relative(rootDir, finalOutPath)}`,
  );
}

run().catch((err) => {
  console.error("[dolly3d:render] Error:", err.message);
  process.exit(1);
});
