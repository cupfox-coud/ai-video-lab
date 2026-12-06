// 渲染工具（Windows 上运行）。遵守 ai-video-lab「主机内存不稳定」规矩：
//   不用 libx264；先出 PNG 帧序列 → h264_nvenc 编码 → 完整解码校验，失败重试（只重编码，不重渲染）
//
//   静帧审片：node tools/render.mjs --still 0,45,90 [--comp EnvCheck]        → out/stills/EnvCheck_f0045.png
//   出视频：  node tools/render.mjs --comp EnvCheck [--frames 0-119] [--out out/x.mp4] [--audio a.wav] [--cq 16] [--keep]
//   传给 Remotion 的其他参数放在 -- 之后，例如：-- --props={"rank":7} --scale=0.5
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const proj = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(proj, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
const dd = process.argv.indexOf('--');
const pass = dd >= 0 ? process.argv.slice(dd + 1) : [];
const own = dd >= 0 ? process.argv.slice(2, dd) : process.argv.slice(2);
const args = Object.fromEntries(own.reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]] : a), []));
const comp = args.comp || 'EnvCheck';
const FPS = Number(args.fps || 30);

const run = (cmd, argv, opts = {}) => new Promise((res) => {
  let err = '';
  const c = spawn(cmd, argv, { cwd: proj, stdio: ['ignore', opts.quiet ? 'ignore' : 'inherit', 'pipe'] });
  c.stderr.on('data', (d) => { err += d; if (!opts.quiet) process.stderr.write(d); });
  c.on('close', (code) => res({ code, err }));
});
const remotion = (...a) => run(process.execPath, [CLI, ...a]);

if (args.still) {
  const dir = path.join(proj, 'out', 'stills');
  fs.mkdirSync(dir, { recursive: true });
  for (const f of String(args.still).split(',').map(Number)) {
    const out = path.join(dir, `${comp}_f${String(f).padStart(4, '0')}.png`);
    const { code } = await remotion('still', 'src/index.ts', comp, out, `--frame=${f}`, ...pass);
    if (code !== 0) process.exit(code);
    console.log('still', out);
  }
  process.exit(0);
}

const out = path.resolve(proj, args.out || `out/${comp}.mp4`);
const fdir = path.join(proj, 'out', '_frames', path.basename(out, '.mp4'));
fs.rmSync(fdir, { recursive: true, force: true });
fs.mkdirSync(fdir, { recursive: true });
fs.mkdirSync(path.dirname(out), { recursive: true });
const t0 = Date.now();

// 1) 帧序列
const extra = [args.frames ? `--frames=${args.frames}` : null, args.concurrency ? `--concurrency=${args.concurrency}` : null].filter(Boolean);
const r = await remotion('render', 'src/index.ts', comp, fdir, '--sequence', '--image-format=png', ...extra, ...pass);
if (r.code !== 0) { console.error('帧序列渲染失败'); process.exit(1); }
// Remotion 的文件名带前缀和补零位数不固定，统一改成 00000.png
const pngs = fs.readdirSync(fdir).filter((f) => f.endsWith('.png')).sort((a, b) => Number(a.match(/(\d+)\.png$/)[1]) - Number(b.match(/(\d+)\.png$/)[1]));
pngs.forEach((f, i) => fs.renameSync(path.join(fdir, f), path.join(fdir, `_${String(i).padStart(5, '0')}.png`)));
console.log(`帧序列 ${pngs.length} 帧，${((Date.now() - t0) / 1000).toFixed(0)} s`);

// 2) NVENC 编码 + 3) 完整解码校验，最多 6 次
const ain = args.audio ? ['-i', path.resolve(proj, args.audio)] : [];
const amap = args.audio ? ['-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-shortest'] : [];
const encode = () => run('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(fdir, '_%05d.png'), ...ain,
  '-c:v', 'h264_nvenc', '-preset', 'p7', '-tune', 'hq', '-rc', 'vbr', '-cq', String(args.cq || 16), '-b:v', '0',
  '-pix_fmt', 'yuv420p', ...amap, '-movflags', '+faststart', out]);
const verify = async () => { const v = await run('ffmpeg', ['-v', 'error', '-i', out, '-f', 'null', '-'], { quiet: true }); return v.code === 0 && !v.err.trim(); };
let ok = false;
for (let k = 1; k <= 6 && !ok; k++) {
  const e = await encode();
  if (e.code !== 0) console.log(`第 ${k} 次编码异常退出 (code ${e.code})，重试`);
  else if (!(await verify())) console.log(`第 ${k} 次编码结果有解码错误，重试`);
  else ok = true;
}
if (!ok) { console.error('编码 6 次仍失败，帧序列保留在', fdir); process.exit(1); }
if (!args.keep) fs.rmSync(fdir, { recursive: true, force: true });
console.log('done', out, `${((Date.now() - t0) / 1000).toFixed(0)} s，已通过完整解码校验`);
