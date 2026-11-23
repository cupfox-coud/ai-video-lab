// 入口：加载素材 → 搭舞台 → 暴露 renderFrame(t) / seek(t)，供逐帧导出与预览
import * as THREE from '../vendor/three.module.js';
import { W, H, SS, PAL, ASSET, CUE } from './config.js';
import { createStage, makeBreakoutMesh, px2m, SW, SH } from './stage.js';
import { frame, WIN, WORLDS, docRect } from './shots.js';
import { createLayerViewer } from './layers3d.js';
import { createCorridor } from './corridor.js';
import { clipsAt as clipsV2 } from './v2.js';
import { clipsOpen, prepOpen } from './open.js';
import { clipsS3 } from './s3.js';
import { clipsS5 } from './s5.js';
import { clipsLate, LATE_CLIPS } from './late.js';
const clipsAt = (t) => [...clipsOpen(t), ...clipsS3(t), ...clipsV2(t), ...clipsS5(t), ...clipsLate(t)];
import { clamp, lerp, rng, ease, hit } from './util.js';
import * as UI from './ui.js';

const A = { img: {} };

async function init() {
  // 1. 字体：全部加载完成后才开始渲染（避免回退字体闪入）
  const fonts = ['400 13px Inter', '600 13px Inter', '400 13px "Noto Sans SC"', '400 13px "Cascadia Mono"', '600 31px "Shippori Mincho B1"', '400 13px "Yu Gothic UI"'];
  await Promise.all(fonts.map((f) => document.fonts.load(f, 'Aa字かえれ千')));
  await document.fonts.ready;
  // 2. 图片与数据
  const load = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('load ' + src)); im.src = src; });
  [A.img.reach, A.img.lookup] = await Promise.all([load(ASSET.reach), load(ASSET.lookup)]);
  A.envelope = (await (await fetch(ASSET.envelope)).json()).env;
  const LK = Object.keys(ASSET.layers);
  const limgs = await Promise.all(LK.map((k) => load(ASSET.layers[k])));
  A.img.layers = Object.fromEntries(LK.map((k, i) => [k, limgs[i]]));
  const dr = docRect();
  A.viewer = createLayerViewer({ ...A.img.layers, orig: A.img.reach }, dr.vw, dr.vh, SS);
  A.draw = await prepOpen(load);
  A.worlds = (await Promise.all(['snow', 'sea', 'desert', 'forest', 'lantern', 'aurora', 'sakura', 'maple', 'neon', 'sunflower', 'bamboo', 'islands', 'lighthouse', 'fireflies', 'terraces', 'canyon'].map((n) => load(`assets/worlds/${n}.png`).catch(() => null)))).filter(Boolean);   // S3 的世界（GPT Image，缺图时自动跳过）
  A.fig = await load('assets/worlds/fig_0.png');                                                                  // 背对我们的她（镜头 E 抠像）                       // 开头“起笔”：线稿、笔画时刻、上色分区
  A.corridor = createCorridor(await load('assets/layers/a0_line_bold.png'), W * SS, H * SS);
  // H3 片段帧：按需加载并缓存（确定性渲染：每帧渲染前先等待所需帧就绪）
  const clipPath = { A: (i) => `assets/clips/A72k/${String(i).padStart(4, '0')}.png`, B: (i) => `assets/clips/B/${String(i).padStart(4, '0')}.jpg`, H: (i) => `assets/clips/Bhand/${String(i).padStart(4, '0')}.png`, C: (i) => `assets/clips/C72/${String(i).padStart(4, '0')}.jpg`, E: (i) => `assets/clips/E/${String(i).padStart(4, '0')}.jpg`, S: (i) => `assets/clips/S/${String(i).padStart(4, '0')}.jpg`, K: (i) => `assets/clips/Ek/${String(i).padStart(4, '0')}.png`, L: (i) => `assets/clips/El/${String(i).padStart(4, '0')}.png`, X: (i) => `assets/clips/Ef/${String(i).padStart(4, '0')}.webp` };
  for (const [k, v] of Object.entries(LATE_CLIPS)) clipPath[k] = v.path;
  const cache = new Map();
  A.loadClip = async (c, i) => {
    const k = c + i;
    if (cache.has(k)) return cache.get(k);
    const im = await load(clipPath[c](i)).catch(() => null);           // 缺帧时跳过这张图，不中断整帧渲染
    cache.set(k, im);
    if (cache.size > 160) cache.delete(cache.keys().next().value);
    return im;
  };
  A.clipImg = (c, i) => cache.get(c + i) || null;

  const S = createStage(document.getElementById('c'));
  A.S = S;
  const gl = S.renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  window.gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown';

  // ---------- 破屏层对象 ----------
  const C0 = new THREE.Vector3(0, 0, 0.6274); // 参考视点：正对屏幕的录屏相机
  const texOf = (img) => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
  // 伸手立绘的纵深：沿“肩 → 指尖”方向逐渐向观众隆起，身体保持在屏幕里
  // 手掌是一张平行于屏幕、整体前浮的“卡片”：按立绘标定的手部多边形（含柔和边缘），头发与身体留在屏幕里
  const HAND = [[0.0, 0.56], [0.02, 0.46], [0.08, 0.435], [0.13, 0.405], [0.2, 0.395], [0.27, 0.405], [0.33, 0.415], [0.345, 0.52], [0.42, 0.553], [0.515, 0.578],
    [0.515, 0.622], [0.42, 0.64], [0.335, 0.672], [0.25, 0.688], [0.15, 0.665], [0.06, 0.632]];
  const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; const k = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)); return Math.hypot(px - ax - dx * k, py - ay - dy * k); };
  const handMask = (u, v) => {
    let inside = false, dmin = 9;
    for (let i = 0, j = HAND.length - 1; i < HAND.length; j = i++) {
      const [xi, yi] = HAND[i], [xj, yj] = HAND[j];
      if ((yi > v) !== (yj > v) && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) inside = !inside;
      dmin = Math.min(dmin, segDist(u, v, xi, yi, xj, yj));
    }
    const sd = inside ? dmin : -dmin;                 // 有符号距离（内正外负）
    return ease.inOut(clamp(0.5 + sd / 0.016));
  };
  const reachDepth = (u, v) => 0.075 * handMask(u, v);  // 仅用于估算指尖位置
  const reachTex = texOf(A.img.reach);
  const reachBody = makeBreakoutMesh(reachTex, { x: 0, y: 0, w: 100, h: 150 }, () => 0, C0, 110, handMask, 0);
  const reachHand = makeBreakoutMesh(reachTex, { x: 0, y: 0, w: 100, h: 150 }, () => 0.075, C0, 110, handMask, 1);
  reachHand.renderOrder = 4;
  const reach = new THREE.Group(); reach.add(reachBody, reachHand);
  reach.visible = false; S.breakout.add(reach);
  const handTex = new THREE.Texture(); handTex.colorSpace = THREE.SRGBColorSpace; handTex.anisotropy = 8;
  const handOut = makeBreakoutMesh(handTex, { x: 0, y: 0, w: 100, h: 100 }, () => 0.065, C0, 60, () => 1, 1);
  handOut.renderOrder = 4; handOut.visible = false; S.breakout.add(handOut);

  // 窗口碎片：从 Atelier 窗口边框裁下的真实 UI 片段
  const R = rng(41);
  const shards = Array.from({ length: 16 }, (_, i) => {
    const cv = document.createElement('canvas'); cv.width = 240; cv.height = 120;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
    m.renderOrder = 4; m.visible = false; S.breakout.add(m);
    // 碎片来自文档视口边缘 / 标题栏
    const src = [[60, 130, 700, 70], [300, 230, 900, 30], [1640, 250, 250, 110], [1640, 330, 250, 190], [80, 900, 1500, 110]][i % 5];
    const sx = src[0] + R() * (src[2] - 140), sy = src[1] + R() * Math.max(1, src[3] - 40);
    return { m, cv, tex, sx, sy, w: 90 + R() * 150, h: 34 + R() * 46, vx: (R() - 0.7) * 0.5, vy: (R() - 0.35) * 0.3, vz: 0.12 + R() * 0.3, rx: (R() - 0.5) * 6, ry: (R() - 0.5) * 6, rz: (R() - 0.5) * 4 };
  });

  // 三维光标：最终段，“你”的光标作为实物来到屏幕这一侧
  const arrow = new THREE.Shape();
  [[0, 0], [0, -25], [6.2, -19.4], [10.4, -29], [14.6, -27.2], [10.5, -17.8], [18.6, -17.8]].forEach(([x, y], i) => (i ? arrow.lineTo(x, y) : arrow.moveTo(x, y)));
  arrow.closePath();
  const cursor3d = new THREE.Group();
  const cm = new THREE.Mesh(new THREE.ExtrudeGeometry(arrow, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.35, bevelSegments: 5, curveSegments: 4 }),
    new THREE.MeshPhysicalMaterial({ color: '#cfc6ba', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 }));
  const outline = new THREE.Mesh(new THREE.ExtrudeGeometry(arrow, { depth: 1.3, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 1.0, bevelSegments: 3 }), new THREE.MeshStandardMaterial({ color: '#141918', roughness: 0.5 }));
  outline.position.z = 0.15;
  const dot = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 0.6), new THREE.MeshBasicMaterial({ color: PAL.red, toneMapped: false }));
  dot.position.set(2.3, -5.3, 5.4);
  cursor3d.add(outline, cm);
  cursor3d.scale.setScalar(0.00105); cursor3d.visible = false;
  S.scene.add(cursor3d);
  const keyLight = new THREE.PointLight('#ffffff', 0.6, 2); S.scene.add(keyLight);
  const spark = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 96), new THREE.MeshBasicMaterial({ color: PAL.warm, transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }));
  spark.renderOrder = 5; spark.visible = false; S.scene.add(spark);

  // 飞出屏幕的世界窗口
  const worlds = WORLDS.map(([kind, x, y, w, h], i) => {
    const cv = document.createElement('canvas'); cv.width = w * 1.5; cv.height = h * 1.5;
    const c = cv.getContext('2d'); c.scale(1.5, 1.5);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide }));
    m.renderOrder = 4; m.visible = false; S.breakout.add(m);
    return { m, c, tex, kind, x, y, w, h, i };
  });

  const sctx = S.screenCanvas.getContext('2d');

  const out = document.getElementById('o'), octx = out.getContext('2d');
  window.renderFrame = async (t) => {
    const F0 = frame(t, A);
    const n = (F0.mb && F0.mb.samples) || 1, shutter = (F0.mb && F0.mb.shutter) || 0;
    const times = n > 1 ? Array.from({ length: n }, (_, i) => t + ((i + 0.5) / n - 0.5) * shutter / 30) : [t];
    await Promise.all(times.flatMap((tt) => clipsAt(tt)).map(([c, i]) => A.loadClip(c, i)));
    times.forEach((tt, i) => {
      renderOnce(tt);
      octx.globalAlpha = 1 / (i + 1);
      octx.drawImage(S.renderer.domElement, 0, 0, W, H);
    });
    octx.globalAlpha = 1;
    return true;
  };
  const renderOnce = (t) => {
    const F = frame(t, A);
    // ---- 屏幕内容 ----
    sctx.setTransform(SS, 0, 0, SS, 0, 0);
    const cur = F.screen.cursorFn ? F.screen.cursorFn() : null;
    F.screen.draw(sctx, cur);
    if (!F.screen.ownCursor && F.screen.cursorFn) UI.cursor(sctx, cur);
    S.screenTex.needsUpdate = true;

    // ---- 相机 ----
    S.camera.fov = F.cam.fov; S.camera.updateProjectionMatrix();
    S.camera.position.set(...F.cam.pos);
    S.camera.up.set(Math.sin(F.cam.roll || 0), Math.cos(F.cam.roll || 0), 0);
    S.camera.lookAt(new THREE.Vector3(...F.cam.target));
    if (window.debugCam === 'front') { S.camera.fov = 30; S.camera.updateProjectionMatrix(); S.camera.position.set(0, 0, 0.6274); S.camera.lookAt(0, 0, 0); }

    // ---- 光学层与玻璃 ----
    const ou = S.optics.material.uniforms;
    ou.uAmt.value = F.optics.amt; ou.uRow.value = F.optics.row; ou.uVig.value = F.optics.vig;
    S.glass.material.uniforms.uAmt.value = F.glass;
    S.glass.material.uniforms.uGlint.value = F.glassStreak ?? -2;
    S.glass.material.uniforms.uCam.value.copy(S.camera.position);
    if (new URLSearchParams(location.search).get('optics') === '0') { S.optics.visible = false; S.glass.visible = false; }

    // ---- 房间光 ----
    S.screenLight.color.set(F.light.color); S.screenLight.intensity = F.light.intensity;

    // ---- 破屏层 ----
    reach.visible = false; cursor3d.visible = false; spark.visible = false; shards.forEach((s) => (s.m.visible = false)); worlds.forEach((w) => (w.m.visible = false));
    const B = F.breakout;
    S.crack.visible = false;
    handOut.visible = false;
    if (F.handOut) {
      const img = A.clipImg('H', F.handOut.frame);
      if (img) {
        if (handTex.image !== img) { handTex.image = img; handTex.needsUpdate = true; }
        handOut.visible = true;
        handOut.userData.update(F.handOut.rect, F.handOut.depth / 0.065);
        const u = handOut.material.uniforms;
        u.uRim.value = 0.5; u.uRimCol.value.set('#fff0e6');
      }
    }
    if (B && (B.kind === 'reach' || B.kind === 'final')) {
      reach.visible = true;
      for (const m of [reachBody, reachHand]) {
        m.userData.update(B.rect, B.pop * (B.depth || 0.075) / 0.075);
        const u = m.material.uniforms;
        u.uClip.value.set(...(B.clip || [0, 0, 1920, 1080]));
        u.uRim.value = B.kind === 'final' ? 0.3 : 0.45;
        u.uRimCol.value.set(B.kind === 'final' ? '#cfeff7' : '#ffb0a0');
      }
    }
    if (B && B.crack && B.crack.k > 0) {
      S.crack.visible = true;
      const cc = S.crackCanvas.getContext('2d');
      cc.globalAlpha = B.crack.a ?? 1;                       // 之后的段落里裂纹一直留着，但只是淡淡一层
      drawCracks(cc, B.crack.x, B.crack.y, B.crack.k);
      cc.globalAlpha = 1;
      S.crackTex.needsUpdate = true;
    }
    if (B && (B.kind === 'reach' || B.kind === 'reachless') && B.shards >= 0) {
      const k = B.shards;
      shards.forEach((s, i) => {
        if (k > 2.6) return;
        s.m.visible = true;
        const c = s.cv.getContext('2d');
        c.clearRect(0, 0, 240, 120);
        const gx = (B.kind === 'reachless' ? B.crack.x - 260 + (i * 97) % 520 : s.sx), gy = (B.kind === 'reachless' ? B.crack.y - 160 + (i * 61) % 320 : s.sy);
        c.globalAlpha = B.kind === 'reachless' ? 0.75 : 1;
        c.drawImage(S.screenCanvas, gx * SS, gy * SS, s.w * SS, s.h * SS, 0, 0, 240, 120);
        c.globalAlpha = 1;
        if (B.kind === 'reachless') { const gg = c.createLinearGradient(0, 0, 240, 120); gg.addColorStop(0, 'rgba(255,255,255,0.35)'); gg.addColorStop(0.5, 'rgba(255,255,255,0)'); gg.addColorStop(1, 'rgba(255,255,255,0.2)'); c.fillStyle = gg; c.fillRect(0, 0, 240, 120); }
        c.strokeStyle = B.kind === 'reachless' ? 'rgba(255,250,240,0.95)' : i % 3 ? 'rgba(238,228,217,0.75)' : 'rgba(165,38,64,0.9)'; c.lineWidth = B.kind === 'reachless' ? 2 : 3; c.strokeRect(1.5, 1.5, 237, 117);
        s.tex.needsUpdate = true;
        // 从手掌撞击点向外迸射
        const P = px2m(B.crack.x + (s.sx - 960) * 0.18, B.crack.y + (s.sy - 540) * 0.18);
        const e = 1 - Math.exp(-k * 3.2);
        const fwd = B.kind === 'reachless' ? 1.6 : 0.6, spread = B.kind === 'reachless' ? 0.75 : 0.35;
        s.m.position.set(P.x + s.vx * e * spread, P.y + s.vy * e * spread - 0.03 * k * k, 0.002 + s.vz * e * fwd);
        s.m.rotation.set(s.rx * e * 0.4, s.ry * e * 0.4, s.rz * e * 0.3);
        s.m.scale.set(s.w / 1920 * SW * (B.kind === 'reachless' ? 1.6 : 1), s.h / 1080 * SH * (B.kind === 'reachless' ? 1.6 : 1), 1);
        s.m.material.opacity = 1 - clamp((k - 1.6) / 1.0);
      });
    }
    if (F.cursorFly && F.cursorFly.k < 1.4) {
      // 光标被掌心拍出屏幕：从撞击点旋转着飞向观众
      const { k, x, y } = F.cursorFly;
      const P = px2m(x, y);
      cursor3d.visible = true;
      const e = 1 - Math.exp(-k * 3.0);
      cursor3d.scale.setScalar(0.0034);
      cursor3d.position.set(P.x + 0.2 * e, P.y + 0.12 * e - 0.02 * k * k, 0.03 + 0.3 * e);
      cursor3d.lookAt(S.camera.position); cursor3d.rotateZ(0.3 + e * 4.2); cursor3d.rotateX(0.25 * Math.sin(e * 6)); cursor3d.rotateY(0.35 * Math.sin(e * 4));
      keyLight.position.set(P.x - 0.1, P.y + 0.15, 0.45); keyLight.intensity = 0.12;
    }
    if (B && B.kind === 'final') {
      // 光标从观众一侧伸向玻璃，与她穿出的指尖相触
            const r = B.rect;
      const P = px2m(r.x + 0.158 * r.w, r.y + 0.418 * r.h);
      const d = (B.depth || 0.075) * B.pop + 0.0001;
      const k = (C0.z - d) / C0.z;
      const fx = C0.x + (P.x - C0.x) * k, fy = C0.y + (P.y - C0.y) * k;
      cursor3d.visible = true;
      const app = ease.outExpo(clamp((t - CUE.drop2 + 0.6) / 1.4));
      cursor3d.position.set(fx - 0.0012 - 0.08 * (1 - app), fy + 0.0012 + 0.03 * (1 - app), d + 0.004 + 0.25 * (1 - app));
      // 正面朝向镜头，再带一点倾斜，让厚度和倒角可见
      cursor3d.lookAt(S.camera.position);
      // 箭头翻转：从观众这一侧、自左方迎向她的指尖——尖端对尖端，箭身不遮挡手
      cursor3d.rotateZ(Math.PI * 1.2); cursor3d.rotateY(0.25); cursor3d.rotateX(0.08);
      keyLight.position.set(fx - 0.15, fy + 0.12, d + 0.3); keyLight.intensity = 0.35;
      // 指尖与光标相触：一圈暖光环（与片头点击涟漪同一语言）
      const ck = clamp((t - CUE.drop2 - 0.45) / 1.6);
      spark.visible = ck > 0 && ck < 1;
      spark.position.set(fx - 0.002, fy + 0.002, d + 0.006);
      spark.scale.setScalar(0.002 + 0.016 * ease.out(ck));
      spark.material.opacity = (1 - ck) * 0.9;
      spark.lookAt(S.camera.position);
      worlds.forEach((w) => {
        const fl = clamp(B.fly / 6);
        w.m.visible = true;
        UI.windowFrame(w.c, { x: 0, y: 0, w: w.w, h: w.h, title: `世界 #${String(127 + w.i * 113).padStart(4, '0')}`, icon: 'orb' }, (c, x2, y2, w2, h2) => UI.worldScene(c, x2, y2, w2, h2, ['day', 'field', 'dawn'][w.i % 3], 11 + w.i, 1, t));
        w.tex.needsUpdate = true;
        const P0 = px2m(w.x + w.w / 2, w.y + w.h / 2);
        const R2 = rng(70 + w.i);
        const out = ease.out(clamp((B.fly - w.i * 0.06) / 2.2)) * (0.35 + R2() * 0.45);
        w.m.position.set(P0.x * (1 + out * 0.9), P0.y * (1 + out * 0.7), 0.003 + out);
        w.m.rotation.set((R2() - 0.5) * 0.6 * out, (R2() - 0.5) * 0.9 * out + (P0.x > 0 ? -0.35 : 0.35) * out, (R2() - 0.5) * 0.3 * out);
        w.m.scale.set(w.w / 1920 * SW, w.h / 1080 * SH, 1);
      });
    }

    // ---- 镜头前字幕 ----
    const hctx = S.hudCanvas.getContext('2d');
    hctx.clearRect(0, 0, W, H);
    if (F.hud) UI.caption(hctx, { t, y: 948, hud: true });
    if (F.hudDraw) F.hudDraw(hctx);                       // 镜头前的固定叠层（歌词等）：不随推拉摇移
    S.hudTex.needsUpdate = true;
    S.hud.uniforms.uOn.value = F.hud || F.hudDraw ? 1 : 0;

    // ---- 后期 ----
    const L = S.lens.uniforms;
    L.uCA.value = F.lens.ca; L.uVig.value = F.lens.vig; L.uGrain.value = F.lens.grain; L.uExpo.value = F.lens.expo; L.uFlash.value = F.lens.flash;
    L.uSeed.value = Math.round(t * 30) % 997; L.uLift.value.set(...F.lens.lift);
    L.uDist.value = F.lens.dist || 0; L.uZoomBlur.value = F.lens.zoomBlur || 0; L.uCenter.value.set(...(F.lens.center || [0.5, 0.5]));
    S.bloom.strength = F.bloom.strength; S.bloom.radius = F.bloom.radius; S.bloom.threshold = F.bloom.threshold;
    S.composer.render();
    return true;
  };
  window.seek = window.renderFrame;
  for (const k of ['ready']) void k;
  window.ready = true;
}

// 玻璃裂纹：以撞击点为中心的放射裂纹 + 同心碎环，固定种子，k 为生长进度
function drawCracks(ctx, cx, cy, k) {
  ctx.clearRect(0, 0, W, H);
  const R = rng(7);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const rays = 17;
  const pts = [];
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2 + (R() - 0.5) * 0.3;
    const len = 220 + R() * 520;
    let x = cx, y = cy, a = a0;
    const path = [[x, y]];
    for (let d = 0; d < len; d += 18 + R() * 30) { a += (R() - 0.5) * 0.35; x += Math.cos(a) * 26; y += Math.sin(a) * 26; path.push([x, y]); }
    pts.push(path.slice(0, Math.max(1, Math.ceil(path.length * ease.outExpo(k)))));
  }
  for (const [w, col, glow] of [[5, 'rgba(10,12,12,0.4)', 0], [2.4, 'rgba(244,236,226,0.95)', 10]]) {
    ctx.lineWidth = w; ctx.strokeStyle = col; ctx.shadowColor = 'rgba(255,240,225,0.9)'; ctx.shadowBlur = glow;
    for (const p of pts) { ctx.beginPath(); p.forEach(([x, y], j) => (j ? ctx.lineTo(x + (w > 2 ? 1.5 : 0), y + (w > 2 ? 1.5 : 0)) : ctx.moveTo(x, y))); ctx.stroke(); }
  }
  ctx.shadowBlur = 0;
  // 被手打穿的破洞：锯齿状轮廓，洞内的玻璃已经不在（略暗），边缘一圈高光
  const hk = ease.outExpo(k);
  const hole = []; for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; const rr = 250 * (0.78 + R() * 0.4) * hk; hole.push([cx + Math.cos(a) * rr * 1.25, cy + Math.sin(a) * rr]); }
  ctx.beginPath(); hole.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,248,236,0.95)'; ctx.shadowColor = 'rgba(255,240,225,1)'; ctx.shadowBlur = 14; ctx.stroke();
  ctx.shadowBlur = 0;
  // 同心碎环
  ctx.strokeStyle = 'rgba(238,228,217,0.7)'; ctx.lineWidth = 1.6;
  for (const rr of [60, 140, 260]) {
    const r = rr * ease.outExpo(k);
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; const j = r * (1 + (R() - 0.5) * 0.12); i ? ctx.lineTo(cx + Math.cos(a) * j, cy + Math.sin(a) * j) : ctx.moveTo(cx + Math.cos(a) * j, cy + Math.sin(a) * j); }
    ctx.stroke();
  }
  // 撞击点白光
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 90);
  g.addColorStop(0, `rgba(255,236,220,${0.85 * (1 - k * 0.5)})`); g.addColorStop(1, 'rgba(255,236,220,0)');
  ctx.fillStyle = g; ctx.fillRect(cx - 90, cy - 90, 180, 180);
}

init().catch((e) => { window.initError = String(e && e.stack || e); console.error(e); });
