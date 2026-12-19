/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Renders the motion study's samples (docs/motion/*.svg, written by
// samples.mjs) to an MP4 and a still each, for the study's pull request;
// neither is committed. Chromium draws every frame at 1280x720 on the page's
// ink with the animations paused and set to the frame's time, 30 frames a
// second, and ffmpeg joins the frames. The still is the drawing with less
// motion, which has to match the last frame.
//
//   (cd crawler && npm ci)          # playwright-core, the crawler's one package
//   (cd crawler && npx playwright-core install chromium)
//   node docs/motion/render.mjs [out]    # out: <tmp>/sshield-motion
//
// PLAYWRIGHT_CORE_FROM=/some/dir/package.json resolves playwright-core from
// another folder instead, as in site/scripts/og.mjs. ffmpeg must be on the PATH.

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const out = process.argv[2] ?? join(tmpdir(), "sshield-motion");
const FPS = 30;
const W = 1280;
const H = 720;
const INK = "#14171d";

const require = createRequire(process.env.PLAYWRIGHT_CORE_FROM ?? join(root, "crawler", "package.json"));
const { chromium } = require("playwright-core");

const html = svg =>
  `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:${INK}}body>svg{display:block;width:${W}px;height:${H}px}</style>${svg}`;

const frame = i => `f${String(i).padStart(4, "0")}.png`;

// How many pixels of two PNGs differ by more than 64 in a channel: the edges
// of a part drawn while it moves and while it stands differ by less.
const differ = (page, a, b) =>
  page.evaluate(
    async ([a, b]) => {
      const pixels = async src => {
        const img = new Image();
        img.src = `data:image/png;base64,${src}`;
        await img.decode();
        const g = new OffscreenCanvas(img.width, img.height).getContext("2d");
        g.drawImage(img, 0, 0);
        return g.getImageData(0, 0, img.width, img.height).data;
      };
      const [x, y] = await Promise.all([pixels(a), pixels(b)]);
      let n = 0;
      for (let i = 0; i < x.length; i += 4) if ([0, 1, 2].some(c => Math.abs(x[i + c] - y[i + c]) > 64)) n++;
      return n;
    },
    [a.toString("base64"), b.toString("base64")],
  );

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
try {
  for (const name of readdirSync(here).filter(f => f.endsWith(".svg")).map(f => f.slice(0, -4))) {
    const svg = readFileSync(join(here, `${name}.svg`), "utf8");
    const work = mkdtempSync(join(tmpdir(), `sshield-${name}-`));
    const page = await browser.newPage({ viewport: { width: W, height: H }, reducedMotion: "no-preference" });
    await page.setContent(html(svg));
    // Every part runs on the sample's one clock: the longest animation.
    const T = await page.evaluate(() => {
      const all = document.getAnimations();
      for (const a of all) a.pause();
      return Math.max(...all.map(a => a.effect.getComputedTiming().endTime));
    });
    const last = Math.round((T / 1000) * FPS);
    for (let i = 0; i <= last; i++) {
      await page.evaluate(t => {
        for (const a of document.getAnimations()) a.currentTime = t;
      }, Math.min(T, (i * 1000) / FPS));
      await page.screenshot({ path: join(work, frame(i)) });
    }
    await page.close();
    const mp4 = join(out, `${name}.mp4`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(work, "f%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", mp4]);
    const still = await browser.newPage({ viewport: { width: W, height: H }, reducedMotion: "reduce" });
    await still.setContent(html(svg));
    const png = join(out, `${name}-still.png`);
    await still.screenshot({ path: png });
    const off = await differ(still, readFileSync(png), readFileSync(join(work, frame(last))));
    await still.close();
    rmSync(work, { recursive: true, force: true });
    console.log(`${name}: ${T} ms, ${last + 1} frames, MP4 ${statSync(mp4).size} bytes; ${off ? `the still differs from the last frame in ${off} pixels` : "the still matches the last frame"}`);
  }
} finally {
  await browser.close();
}
