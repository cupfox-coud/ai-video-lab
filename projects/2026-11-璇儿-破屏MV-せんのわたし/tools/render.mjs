// 渲染工具（在 Windows 上运行）：せんのわたし · 破屏
//   静帧审片：node tools/render.mjs --stills 0.5,6.4,20     → out/stills/*.png
//   导出视频：node tools/render.mjs --from 0 --to 119.56 --out out/xxx.mp4 [--fps 30] [--part 0/1]
// 流程：内置静态服务器 → 系统 Chrome（显卡加速）打开页面 → 逐帧调用 renderFrame(t) 并截图 → 通过管道交给 FFmpeg 编码并混入 BGM
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const proj = path.resolve(here, '..');
const root = path.resolve(proj, '..');
const BGM = path.join(root, '05_动画BGM', '定稿', 'BGM_定稿_せんのわたし.mp3');

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]] : a), []));
const FPS = Number(args.fps || 30);

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.css': 'text/css' };
function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); rsp.end(); return; }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

async function openPage(port) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const browser = await chromium.launch({ channel: 'chrome', args: [`--use-angle=${args.angle || 'vulkan'}`, '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--disable-background-timer-throttling'] });
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('console', (m) => { if (args.debug || m.type() === 'error' || m.type() === 'warning') console.log(`[page ${m.type()}]`, m.text().slice(0, 1500)); });
    page.on('requestfailed', (r) => console.log('[requestfailed]', r.url()));
    page.on('response', (r) => { if (r.status() >= 400) console.log('[http]', r.status(), r.url()); });
    page.on('pageerror', (e) => console.log('[pageerror]', e.message));
    page.on('crash', () => console.log('[page crashed]'));
    await page.goto(`http://127.0.0.1:${port}/${encodeURIComponent(path.basename(proj))}/index.html`);
    await page.waitForFunction('window.ready === true || window.initError', null, { timeout: 120000 }).catch(() => {});
    const err = await page.evaluate('window.initError || (window.ready ? null : "init timeout")');
    if (err && attempt < 4) { console.log('init failed:', String(err).slice(0, 200), '→ retry'); await browser.close(); continue; }
    if (err) { await browser.close(); throw new Error(err); }
    const gpu = await page.evaluate('window.gpu');
    if (/NVIDIA/i.test(gpu)) { console.log('GPU:', gpu); return { browser, page }; }
    console.log(`未拿到显卡（${gpu}），第 ${attempt} 次重启浏览器`);
    await browser.close();
  }
  throw new Error('多次尝试仍未拿到显卡');
}

// 多进程并行：把时间轴切成 N 段同时渲染（各自只出画面），最后无损拼接并混入 BGM
if (args.workers && !args.part) {
  const N = Number(args.workers), from = Number(args.from || 0), to = Number(args.to || 119.56);
  const out = path.resolve(proj, args.out || 'out/render.mp4');
  const tmp = path.join(path.dirname(out), '_parts'); fs.mkdirSync(tmp, { recursive: true });
  const frames = Math.round((to - from) * FPS), per = Math.ceil(frames / N);
  const parts = [];
  const t0 = Date.now();
  await Promise.all(Array.from({ length: N }, (_, i) => {
    const f0 = i * per, f1 = Math.min(frames, (i + 1) * per);
    const f = path.join(tmp, `part${i}.mp4`); parts.push(f);
    const extra = ['--crf', String(Math.max(10, Number(args.crf || 18) - 4)), '--preset', 'medium'];
    return new Promise((res, rej) => {
      const c = spawn(process.execPath, [fileURLToPath(import.meta.url), '--part', '1', '--from', String(from), '--f0', String(f0), '--f1', String(f1), '--out', f, ...extra], { stdio: ['ignore', 'pipe', 'pipe'] });
      c.stdout.on('data', (d) => process.stdout.write(`[w${i}] ${d}`)); c.stderr.on('data', (d) => process.stdout.write(`[w${i}!] ${d}`));
      c.on('close', (code) => (code === 0 ? res() : rej(new Error(`worker ${i} exit ${code}`))));
    });
  }));
  // 拼接：concat 分离器逐段解码后统一重编码并混入音轨（直接拼接裸 H.264 码流会在接缝处出现参考帧错误、花屏）
  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, parts.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
  const audio = args.audio ? path.resolve(proj, args.audio) : null;
  const ain = audio ? ['-i', audio] : ['-ss', String(from), '-t', String(to - from), '-i', BGM];
  await new Promise((res) => spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...ain,
    '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', args.preset || 'medium',   // slow 在这台机器上偶发访问冲突崩溃（0xC0000005），输出缺 moov
    '-crf', String(args.crf || 18), '-tune', 'film', '-x264-params', 'aq-mode=3',
    '-pix_fmt', 'yuv420p', '-r', String(FPS), '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-shortest', out], { stdio: 'inherit' }).on('close', res));
  console.log('done', out, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(0);
}

const srv = await serve();
const { browser, page } = await openPage(srv.address().port);
if (args.debug) console.log(await page.evaluate(() => { const c = document.getElementById('c'); const gl = c.getContext('webgl2'); return JSON.stringify({ lost: gl && gl.isContextLost(), w: c.width }); }));
const shot = () => page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: 1920, height: 1080 } });

if (args.evalfile) console.log('eval:', await page.evaluate(fs.readFileSync(path.resolve(proj, args.evalfile), 'utf8')));
if (args.stills) {
  const dir = path.join(proj, 'out', 'stills'); fs.mkdirSync(dir, { recursive: true });
  for (const s of String(args.stills).split(',').map(Number)) {
    await page.evaluate((t) => window.renderFrame(t), s);
    fs.writeFileSync(path.join(dir, `t${s.toFixed(2).padStart(6, '0')}.png`), await shot());
    console.log('still', s);
  }
} else {
  const from = Number(args.from || 0), to = Number(args.to || 119.56);
  const out = path.resolve(proj, args.out || 'out/render.mp4');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  // 帧号区间 [f0, f1)，每帧时间 t = from + 帧号 / FPS，各段严格首尾相接
  const f0 = Number(args.f0 ?? 0), f1 = Number(args.f1 ?? Math.round((to - from) * FPS)), n = f1 - f0;
  const audioIn = args.part ? [] : ['-ss', String(from), '-t', String(to - from), '-i', BGM];
  const maps = args.part ? ['-map', '0:v'] : ['-map', '0:v', '-map', '1:a'];
  const aenc = args.part ? [] : ['-c:a', 'aac', '-b:a', '256k'];
  // 先把每帧存成 PNG，再单独编码：这台机器上的 ffmpeg 偶发访问冲突崩溃（0xC0000005，偏移每次不同），
  // 编码失败时只重跑编码（最多 4 次），不必重渲染
  const fdir = path.join(proj, 'out', '_frames', path.basename(out, '.mp4'));
  fs.rmSync(fdir, { recursive: true, force: true }); fs.mkdirSync(fdir, { recursive: true });
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const t = from + (f0 + i) / FPS;
    await page.evaluate((x) => window.renderFrame(x), t);
    fs.writeFileSync(path.join(fdir, `${String(i).padStart(5, '0')}.png`), await shot());
    if (i % 150 === 0) console.log(`frame ${i}/${n}  t=${t.toFixed(2)}  ${((Date.now() - t0) / (i + 1)).toFixed(0)} ms/frame`);
  }
  const encode = () => new Promise((res) => spawn('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(fdir, '%05d.png'),
    // 用显卡（NVENC）编码：CPU 上的 x264 在这台机器上反复崩溃或写出坏块，NVENC 稳定
    ...audioIn, ...maps, '-c:v', 'h264_nvenc', '-preset', 'p7', '-tune', 'hq', '-rc', 'vbr', '-cq', String(args.crf || 16), '-b:v', '0',
    '-pix_fmt', 'yuv420p', ...aenc, '-movflags', '+faststart', ...(args.part ? [] : ['-shortest']), out],
  { stdio: ['ignore', 'inherit', 'inherit'] }).on('close', res));
  // 编码后完整解码一遍：退出码为 0 也可能写出了坏数据（同一原因），有任何解码错误就重编
  const verify = () => new Promise((res) => { let err = ''; const c = spawn('ffmpeg', ['-v', 'error', '-i', out, '-f', 'null', '-']); c.stderr.on('data', (d) => (err += d)); c.on('close', (k) => res(k === 0 && !err.trim())); });
  let code = -1;
  for (let k = 1; k <= 6 && code !== 0; k++) {
    code = await encode();
    if (code !== 0) console.log(`ffmpeg 第 ${k} 次编码异常退出 (code ${code})，重试`);
    else if (!(await verify())) { code = -2; console.log(`第 ${k} 次编码结果有解码错误，重试`); }
  }
  if (code !== 0) process.exitCode = 1; else if (!args.keep) fs.rmSync(fdir, { recursive: true, force: true });
  console.log('done', out, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
await browser.close();
srv.close();
