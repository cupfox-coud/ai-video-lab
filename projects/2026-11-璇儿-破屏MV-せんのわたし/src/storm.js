// 破屏之后的 3D 空间（S5 用）：几百扇“世界窗口”是悬浮在空间里的面片，碎玻璃是带发光边的三角片；
// 镜头可以任意飞——穿梭隧道、球形空间里横扫、在相撞的窗之间穿过
// 独立 WebGL 渲染器，输出画到屏幕画布上（镜头正对屏幕、铺满画面时，看到的就是这个空间）
import * as THREE from '../vendor/three.module.js';
import { PAL, FONT } from './config.js';
import { rng } from './util.js';

const COLS = 16, ROWS = 8;                     // 窗口内容图集：16 个世界 × 8 个相位组
const TW = 256, TH = 160;

export function createStorm(w, h) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const bg = new THREE.Color('#0b0f0f');
  scene.background = bg;
  const camera = new THREE.PerspectiveCamera(62, w / h, 1, 9000);

  // ---------- 图集 ----------
  const atlasCv = document.createElement('canvas'); atlasCv.width = COLS * TW; atlasCv.height = ROWS * TH;
  const atlas = new THREE.CanvasTexture(atlasCv); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter;
  const small = new Map();
  const smallOf = (img) => { if (!small.has(img)) { const c = document.createElement('canvas'); c.width = 480; c.height = Math.round(480 * img.height / img.width); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); small.set(img, c); } return small.get(img); };
  // frames[g] = 第 g 组此刻的人物帧（已抠像）；worlds = 16 张世界图
  function paintAtlas(worlds, frames) {
    const g = atlasCv.getContext('2d');
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = c * TW, y = r * TH, tb = 18;
      g.save(); g.beginPath(); g.rect(x, y, TW, TH); g.clip();
      g.fillStyle = '#1b2221'; g.fillRect(x, y, TW, TH);
      const wi = worlds[c % worlds.length];
      if (wi) { const im = smallOf(wi), cw = im.width * 0.62, ch = cw * (TH - tb) / TW, R = rng(c * 13 + 1); g.drawImage(im, R() * (im.width - cw), (0.2 + R() * 0.4) * (im.height - ch), cw, ch, x, y + tb, TW, TH - tb); }
      const her = frames[r];
      if (her) { const hh = (TH - tb) * 1.3, hw = hh * her.width / her.height; g.save(); g.translate(x + TW / 2, y + tb + (TH - tb) * 0.55); if ((c + r) % 2) g.scale(-1, 1); g.drawImage(her, -hw / 2, -hh * 0.5, hw, hh); g.restore(); }
      g.fillStyle = '#283130'; g.fillRect(x, y, TW, tb);
      g.fillStyle = PAL.red; g.beginPath(); g.arc(x + 10, y + tb / 2, 4.5, 0, 7); g.fill();
      g.font = `400 10px ${FONT.ui}`; g.fillStyle = '#cfc7bb'; g.textBaseline = 'middle'; g.fillText(`世界 #${String(c * 61 + r * 7 + 101).padStart(4, '0')} · 璇儿`, x + 20, y + tb / 2 + 0.5);
      g.strokeStyle = 'rgba(238,228,217,0.3)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, TW - 2, TH - 2);
      g.restore();
    }
    atlas.needsUpdate = true;
  }

  // ---------- 窗口：实例化面片（正面是图集里的一格，背面是深色卡背） ----------
  const MAXW = 560;
  const winGeo = new THREE.PlaneGeometry(160, 100);
  const aTile = new THREE.InstancedBufferAttribute(new Float32Array(MAXW * 2), 2);
  const aShade = new THREE.InstancedBufferAttribute(new Float32Array(MAXW), 1);
  winGeo.setAttribute('aTile', aTile); winGeo.setAttribute('aShade', aShade);
  const winMat = new THREE.ShaderMaterial({
    uniforms: { uAtlas: { value: atlas }, uRed: { value: 0 }, uFogC: { value: bg }, uFog: { value: new THREE.Vector2(1400, 4200) } },
    vertexShader: /* glsl */`
      attribute vec2 aTile; attribute float aShade; varying vec2 vUv; varying vec2 vTile; varying float vShade; varying float vDepth;
      void main(){ vUv = uv; vTile = aTile; vShade = aShade; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uAtlas; uniform float uRed; uniform vec3 uFogC; uniform vec2 uFog;
      varying vec2 vUv; varying vec2 vTile; varying float vShade; varying float vDepth;
      void main(){
        vec3 col;
        if (gl_FrontFacing) {
          vec2 uv = vec2((vTile.x + vUv.x) / ${COLS}.0, 1.0 - (vTile.y + 1.0 - vUv.y) / ${ROWS}.0);
          col = texture2D(uAtlas, uv).rgb;
        } else {
          float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
          col = mix(vec3(0.85, 0.8, 0.74), vec3(0.11, 0.14, 0.135), smoothstep(0.0, 0.02, e));
          float d = length((vUv - 0.5) * vec2(1.6, 1.0)); col = mix(col, vec3(0.65, 0.15, 0.25), smoothstep(0.09, 0.07, d) * 0.9);
        }
        col *= vShade;
        col = mix(col, col * vec3(1.2, 0.45, 0.5) + vec3(0.07, 0.0, 0.01), uRed * 0.42);
        float f = smoothstep(uFog.x, uFog.y, vDepth);
        gl_FragColor = vec4(mix(col, uFogC, f), 1.0);
      }`,
    side: THREE.DoubleSide,
  });
  const wins = new THREE.InstancedMesh(winGeo, winMat, MAXW);
  wins.frustumCulled = false; scene.add(wins);

  // ---------- 碎玻璃：发光边的三角片（加法混合） ----------
  const MAXS = 480;
  const shGeo = new THREE.BufferGeometry();
  shGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 30, 0, -24, -18, 0, 26, -14, 0], 3));
  shGeo.setAttribute('aBary', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1], 3));
  const shMat = new THREE.ShaderMaterial({
    uniforms: { uRed: { value: 0 }, uFogC: { value: bg }, uFog: { value: new THREE.Vector2(1600, 4400) } },
    vertexShader: /* glsl */`attribute vec3 aBary; varying vec3 vB; varying float vDepth; void main(){ vB = aBary; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`uniform float uRed; uniform vec3 uFogC; uniform vec2 uFog; varying vec3 vB; varying float vDepth;
      void main(){ float e = min(min(vB.x, vB.y), vB.z); float glow = smoothstep(0.07, 0.0, e);
        vec3 tint = mix(vec3(0.62, 0.8, 0.86), vec3(1.0, 0.35, 0.4), uRed);
        vec3 col = tint * 0.1 + vec3(1.0, 0.97, 0.93) * glow * 0.95;
        float f = 1.0 - smoothstep(uFog.x, uFog.y, vDepth);
        gl_FragColor = vec4(col * f, 1.0); }`,
    side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const shards = new THREE.InstancedMesh(shGeo, shMat, MAXS);
  shards.frustumCulled = false; scene.add(shards);

  // ---------- 隧道尽头的光、冲击波环、撞击的裂纹光 ----------
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,244,230,0.6)'); gr.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const exitLight = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  exitLight.visible = false; scene.add(exitLight);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 128), new THREE.MeshBasicMaterial({ color: '#ff5a6e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ring.visible = false; scene.add(ring);
  const crackTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); const R = rng(91);
    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,240,226,1)';
    for (let k = 0; k < 14; k++) { let a = R() * 6.28, x = 256, y = 256; g.lineWidth = 2 + R() * 2; g.beginPath(); g.moveTo(x, y); for (let d = 0; d < 120 + R() * 120; d += 12) { a += (R() - 0.5) * 0.5; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); } g.stroke(); }
    const gr = g.createRadialGradient(256, 256, 0, 256, 256, 110); gr.addColorStop(0, 'rgba(255,230,210,0.9)'); gr.addColorStop(1, 'rgba(255,220,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    return new THREE.CanvasTexture(c);
  })();
  const sparks = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: crackTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.visible = false; scene.add(s); return s; });

  // ---------- 3D 光标（被卷进来、想把窗拉开、被撞飞） ----------
  const arrow = new THREE.Shape();
  [[0, 0], [0, -25], [6.2, -19.4], [10.4, -29], [14.6, -27.2], [10.5, -17.8], [18.6, -17.8]].forEach(([x, y], i) => (i ? arrow.lineTo(x, y) : arrow.moveTo(x, y)));
  arrow.closePath();
  const cursor = new THREE.Group();
  const cb = new THREE.Mesh(new THREE.ExtrudeGeometry(arrow, { depth: 2.2, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.5, bevelSegments: 4 }), new THREE.MeshStandardMaterial({ color: '#efe6da', roughness: 0.35, emissive: '#2a2220', emissiveIntensity: 0.4 }));
  const co = new THREE.Mesh(new THREE.ExtrudeGeometry(arrow, { depth: 1.8, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 1.2, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: '#141918', roughness: 0.6 }));
  co.position.z = 0.25; cursor.add(co, cb); cursor.visible = false; scene.add(cursor);
  scene.add(new THREE.AmbientLight('#c8d0cc', 1.6));
  const key = new THREE.DirectionalLight('#fff2e6', 2.4); key.position.set(-1, 1.5, 2); scene.add(key);

  const dummy = new THREE.Object3D();
  // state: { cam:{pos,look,roll,fov}, wins:[{p:[x,y,z], q:Quaternion|null, look:[x,y,z]|null, s, tile:[c,r], shade}], shards:[{p,rot:[x,y,z],s}], exit, ring, sparks:[{p,s,a}], cursor, red, bg }
  function render(st) {
    camera.fov = st.cam.fov || 62; camera.updateProjectionMatrix();
    camera.position.set(...st.cam.pos);
    camera.up.set(Math.sin(st.cam.roll || 0), Math.cos(st.cam.roll || 0), 0);
    camera.lookAt(...st.cam.look);
    bg.set(st.bg || '#0b0f0f');
    winMat.uniforms.uRed.value = st.red || 0; shMat.uniforms.uRed.value = st.red || 0;
    if (st.fog) winMat.uniforms.uFog.value.set(st.fog[0], st.fog[1]);
    let n = 0;
    for (const wv of st.wins) {
      if (n >= MAXW) break;
      dummy.position.set(...wv.p);
      if (wv.q) dummy.quaternion.copy(wv.q); else if (wv.look) dummy.lookAt(...wv.look);
      if (wv.roll) dummy.rotateZ(wv.roll);
      dummy.scale.set(wv.sx ?? wv.s, wv.s, wv.s);
      dummy.updateMatrix(); wins.setMatrixAt(n, dummy.matrix);
      aTile.setXY(n, wv.tile[0], wv.tile[1]); aShade.setX(n, wv.shade ?? 1);
      n++;
    }
    wins.count = n; wins.instanceMatrix.needsUpdate = true; aTile.needsUpdate = true; aShade.needsUpdate = true;
    let m = 0;
    for (const s of st.shards || []) {
      if (m >= MAXS) break;
      dummy.position.set(...s.p); dummy.rotation.set(...s.rot); dummy.scale.setScalar(s.s); dummy.updateMatrix(); shards.setMatrixAt(m++, dummy.matrix);
    }
    shards.count = m; shards.instanceMatrix.needsUpdate = true;
    exitLight.visible = !!st.exit;
    if (st.exit) { exitLight.position.set(...st.exit.p); exitLight.scale.setScalar(st.exit.s); exitLight.material.opacity = st.exit.a; }
    ring.visible = !!st.ring;
    if (st.ring) { ring.position.set(...st.ring.p); ring.lookAt(camera.position); ring.scale.setScalar(st.ring.r); ring.material.opacity = st.ring.a; }
    sparks.forEach((sp, i) => { const v = (st.sparks || [])[i]; sp.visible = !!v; if (v) { sp.position.set(...v.p); sp.scale.setScalar(v.s); sp.material.opacity = v.a; sp.material.rotation = v.r || 0; } });
    cursor.visible = !!st.cursor;
    if (st.cursor) { cursor.position.set(...st.cursor.p); cursor.lookAt(camera.position); cursor.rotateZ(st.cursor.spin || 0); cursor.rotateX(st.cursor.tilt || 0); cursor.scale.setScalar(st.cursor.s); }
    renderer.render(scene, camera);
    return canvas;
  }
  return { render, paintAtlas, COLS, ROWS };
}
