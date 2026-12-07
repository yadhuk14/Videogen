// usage: node scripts/chunks.mjs <compId> <nChunks>  → prints a JSON matrix [{"i":0,"from":0,"to":99},...] and sets total
// Reads durationInFrames from the composition so the caller never has to know it.
import path from "node:path";
const { bundle } = await import("@remotion/bundler");
const { selectComposition } = await import("@remotion/renderer");
const [id, n = "20"] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const c = await selectComposition({ serveUrl, id, chromiumOptions: { gl: "swangle" }, browserExecutable: process.env.CHROME_PATH || null });
const total = c.durationInFrames, k = Math.min(Number(n), total), size = Math.ceil(total / k);
const m = [];
for (let i = 0, from = 0; from < total; i++, from += size) m.push({ i, from, to: Math.min(total - 1, from + size - 1) });
console.log(JSON.stringify({ total, matrix: m }));
