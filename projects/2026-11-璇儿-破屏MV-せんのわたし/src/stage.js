// 三维舞台：显示器实体、屏幕内容层、独立屏幕光学层（摩尔纹 / 子像素 / 玻璃）、破屏层、后期
import * as THREE from '../vendor/three.module.js';
import { EffectComposer } from '../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '../vendor/jsm/postprocessing/ShaderPass.js';
import { W, H, SS } from './config.js';

// 27 英寸 16:9 显示器（米）
export const SW = 0.5977, SH = 0.3362;
// 屏幕物理像素：2560×1440。光学层按它生成子像素栅格，与相机采样频率干涉产生摩尔纹
const GRID = new THREE.Vector2(2560, 1440);

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#07090a');
  const camera = new THREE.PerspectiveCamera(30, W / H, 0.01, 50);

  // ---------- 屏幕内容层 ----------
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = W * SS; screenCanvas.height = H * SS;
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 16;
  screenTex.generateMipmaps = true;
  screenTex.minFilter = THREE.LinearMipmapLinearFilter;
  const planeGeo = new THREE.PlaneGeometry(SW, SH);
  const screen = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.renderOrder = 0;

  // ---------- 屏幕光学层 A：子像素栅格 × 相机采样 → 摩尔纹（乘法叠加，独立网格） ----------
  const optics = new THREE.Mesh(planeGeo, new THREE.ShaderMaterial({
    uniforms: { uGrid: { value: GRID }, uAmt: { value: 0.2 }, uRow: { value: 0.5 }, uPhase: { value: new THREE.Vector2(0.137, 0.291) }, uVig: { value: 0.25 } },
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv; uniform vec2 uGrid; uniform float uAmt, uRow, uVig; uniform vec2 uPhase;
      // 单个物理像素内的 RGB 竖条子像素与行间隙
      vec3 cell(vec2 p){
        vec2 f = fract(p + uPhase);
        vec3 s = vec3(
          smoothstep(0.02,0.07,f.x) * (1.-smoothstep(0.27,0.32,f.x)),
          smoothstep(0.35,0.40,f.x) * (1.-smoothstep(0.60,0.65,f.x)),
          smoothstep(0.68,0.73,f.x) * (1.-smoothstep(0.93,0.98,f.x)));
        float row = mix(1., smoothstep(0.0,0.14,f.y) * (1.-smoothstep(0.86,1.0,f.y)), uRow);
        return s * row;
      }
      void main(){
        vec2 p = vUv * uGrid;
        vec2 dx = dFdx(p), dy = dFdy(p);
        // 在输出像素覆盖范围内取 4 个固定偏移采样：欠采样产生真实摩尔纹，偏移平均让它细腻不脏
        vec3 m = cell(p + dx*-0.25 + dy*-0.25) + cell(p + dx*0.25 + dy*-0.25) + cell(p + dx*-0.25 + dy*0.25) + cell(p + dx*0.25 + dy*0.25);
        m = clamp(m * 0.25 * 3.15, 0., 1.);
        // 像素越小于输出像素（远景）越趋于均匀，摩尔纹自然淡出
        float foot = length(dx) + length(dy);
        float fade = 1. - smoothstep(2.5, 6.0, foot);
        vec3 mask = mix(vec3(1.), m, uAmt * fade);
        // 面板自身的边缘亮度衰减
        vec2 c = vUv - 0.5;
        mask *= 1. - uVig * smoothstep(0.25, 0.75, length(c * vec2(1.0, 1.25)));
        gl_FragColor = vec4(mask, 1.);
      }`,
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
  }));
  optics.position.z = 0.0003; optics.renderOrder = 2;

  // ---------- 屏幕光学层 B：玻璃反光与菲涅尔（加法叠加，独立网格） ----------
  const glass = new THREE.Mesh(planeGeo, new THREE.ShaderMaterial({
    uniforms: { uAmt: { value: 1 }, uCam: { value: new THREE.Vector3() }, uStreak: { value: 0.0 }, uGlint: { value: -2.0 } },
    vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv; varying vec3 vW; uniform float uAmt, uStreak, uGlint; uniform vec3 uCam;
      void main(){
        vec3 v = normalize(uCam - vW);
        float fres = pow(1. - clamp(v.z, 0., 1.), 4.);
        // 房间里一扇窗在玻璃上的柔和斜向反光，随视角滑动
        float k = vUv.x * 0.8 + vUv.y * 0.55 + v.x * 0.9 - 0.6 + uStreak;
        float streak = exp(-pow(k * 6.0, 2.)) * 0.045 + exp(-pow((k - 0.18) * 14.0, 2.)) * 0.02 + exp(-pow((vUv.x * 0.8 + vUv.y * 0.55 - uGlint) * 16.0, 2.)) * 0.4 * step(-1.5, uGlint);
        float top = smoothstep(0.92, 1.0, vUv.y) * 0.02;
        vec3 col = vec3(0.86, 0.9, 0.95) * (streak + top) + vec3(0.7, 0.8, 0.9) * fres * 0.35;
        gl_FragColor = vec4(col * uAmt, 1.);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  glass.position.z = 0.0006; glass.renderOrder = 3;

  // ---------- 显示器实体 ----------
  const monitor = new THREE.Group();
  monitor.add(screen, optics, glass);
  const bez = 0.0065, depth = 0.022;
  const shape = new THREE.Shape();
  const bw = SW + bez * 2, bh = SH + bez * 2, r = 0.006;
  shape.moveTo(-bw / 2 + r, -bh / 2); shape.lineTo(bw / 2 - r, -bh / 2); shape.quadraticCurveTo(bw / 2, -bh / 2, bw / 2, -bh / 2 + r);
  shape.lineTo(bw / 2, bh / 2 - r); shape.quadraticCurveTo(bw / 2, bh / 2, bw / 2 - r, bh / 2); shape.lineTo(-bw / 2 + r, bh / 2);
  shape.quadraticCurveTo(-bw / 2, bh / 2, -bw / 2, bh / 2 - r); shape.lineTo(-bw / 2, -bh / 2 + r); shape.quadraticCurveTo(-bw / 2, -bh / 2, -bw / 2 + r, -bh / 2);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.0015, bevelSegments: 3, curveSegments: 8 }),
    new THREE.MeshStandardMaterial({ color: '#0b0d0d', roughness: 0.42, metalness: 0.2 }));
  body.position.z = -depth - 0.0028; // 倒角会向前凸出 2mm，整体后移避免遮挡屏幕
  monitor.add(body);
  const back = new THREE.Mesh(new THREE.BoxGeometry(SW * 0.6, SH * 0.55, 0.035), new THREE.MeshStandardMaterial({ color: '#0e1111', roughness: 0.6, metalness: 0.15 }));
  back.position.set(0, -0.02, -depth - 0.02); monitor.add(back);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.018), new THREE.MeshStandardMaterial({ color: '#141717', roughness: 0.35, metalness: 0.6 }));
  neck.position.set(0, -SH / 2 - 0.06, -0.06); monitor.add(neck);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.008, 0.17), new THREE.MeshStandardMaterial({ color: '#141717', roughness: 0.35, metalness: 0.6 }));
  base.position.set(0, -SH / 2 - 0.156, -0.05); monitor.add(base);
  scene.add(monitor);

  // 桌面与鼠标（创作者这一侧的现实）
  // ---- 房间：创作者这一侧的现实（屏幕以外不再是一片死黑） ----
  scene.fog = new THREE.Fog('#07090a', 1.4, 4.2);
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // 桌面木纹（固定种子）
  const woodTex = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#2a2420'; g.fillRect(0, 0, w, h);
    let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) { const y = rnd() * h; g.strokeStyle = `rgba(${rnd() < 0.5 ? '18,14,12' : '60,50,42'},${0.12 + rnd() * 0.2})`; g.lineWidth = 0.6 + rnd() * 2.5; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.004 + i) * 6 + (rnd() - 0.5) * 2); g.stroke(); }
  });
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping; woodTex.repeat.set(2, 1.5);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshStandardMaterial({ map: woodTex, color: '#8a7f78', roughness: 0.42, metalness: 0.0 }));
  // 墙面：透过百叶窗的冷色月光条纹
  const wallTex = canvasTex(1024, 640, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#20272a'); bg.addColorStop(1, '#121618'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w * 0.16, h * 0.08); g.transform(1, 0.18, -0.35, 1, 0, 0);
    for (let i = 0; i < 9; i++) { const lg = g.createLinearGradient(0, 0, 360, 0); lg.addColorStop(0, 'rgba(150,180,200,0)'); lg.addColorStop(0.5, 'rgba(160,190,210,0.3)'); lg.addColorStop(1, 'rgba(150,180,200,0)'); g.fillStyle = lg; g.fillRect(0, i * 34, 360, 18); }
    g.restore();
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), new THREE.MeshBasicMaterial({ map: wallTex, fog: true }));
  wall.position.set(0, 0.35, -0.75); scene.add(wall);
  // 键盘：底座 + 键帽（实例化），键帽边缘有微弱暖色背光
  const kb = new THREE.Group();
  const kbBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.016, 0.14), new THREE.MeshStandardMaterial({ color: '#141617', roughness: 0.4, metalness: 0.3 }));
  kb.add(kbBase);
  const keyGeo = new THREE.BoxGeometry(0.0235, 0.009, 0.0235);
  const keys = new THREE.InstancedMesh(keyGeo, new THREE.MeshStandardMaterial({ color: '#0f1112', roughness: 0.75, emissive: '#3a2418', emissiveIntensity: 0.18 }), 15 * 5);
  let ki = 0; const m4 = new THREE.Matrix4();
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) { m4.makeTranslation(-0.196 + c * 0.028 + (r % 2) * 0.006, 0.012, -0.056 + r * 0.028); keys.setMatrixAt(ki++, m4); }
  kb.add(keys);
  kb.position.set(-0.05, -SH / 2 - 0.152, 0.24); kb.rotation.y = 0.03;
  scene.add(kb);
  desk.rotation.x = -Math.PI / 2; desk.position.set(0, -SH / 2 - 0.16, 0.6);
  scene.add(desk);
  const mouse = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.055, 8, 24), new THREE.MeshStandardMaterial({ color: '#101313', roughness: 0.28, metalness: 0.1 }));
  mouse.rotation.x = Math.PI / 2; mouse.scale.set(1, 1, 0.42);
  mouse.position.set(0.36, -SH / 2 - 0.148, 0.3);
  scene.add(mouse);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff3355', toneMapped: false }));
  led.position.set(0.36, -SH / 2 - 0.135, 0.28); scene.add(led);

  // 屏幕向房间投出的光
  const screenLight = new THREE.SpotLight('#cfd8d4', 2.2, 3.5, 1.35, 0.85, 1.3);
  screenLight.position.set(0, 0, 0.05); screenLight.target.position.set(0, -0.3, 1.2);
  scene.add(screenLight, screenLight.target);
  const amb = new THREE.AmbientLight('#3a4547', 2.0); scene.add(amb);
  // 墙上月光的来源：左上方一束很淡的冷光，勾出显示器和键盘的边缘
  const moon = new THREE.DirectionalLight('#9fb8cc', 2.0); moon.position.set(-1.2, 1.4, 1.0); scene.add(moon);
  // 屏幕对后墙的反射光
  const backLight = new THREE.PointLight('#cfd8d4', 2.5, 1.8, 1.5); backLight.position.set(0, 0.05, -0.2); scene.add(backLight);
  const rim = new THREE.DirectionalLight('#9fb4c0', 0.35); rim.position.set(-1, 1.5, -1); scene.add(rim);

  // ---------- 破屏层 ----------
  const breakout = new THREE.Group();
  scene.add(breakout);

  // ---------- 后期：泛光 + 镜头（暗角 / 色差 / 颗粒 / 曝光） ----------
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(1); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.35, 0.6, 0.82);
  composer.addPass(bloom);
  const lens = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uCA: { value: 0.0015 }, uVig: { value: 0.35 }, uGrain: { value: 0.035 }, uSeed: { value: 0 }, uExpo: { value: 1.06 }, uFlash: { value: 0 }, uLift: { value: new THREE.Vector3(0, 0, 0) }, uDist: { value: 0 }, uZoomBlur: { value: 0 }, uCenter: { value: new THREE.Vector2(0.5, 0.5) } },
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tDiffuse; uniform float uCA, uVig, uGrain, uSeed, uExpo, uFlash, uDist, uZoomBlur; uniform vec3 uLift; uniform vec2 uCenter; varying vec2 vUv;
      float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32+uSeed); return fract(p.x*p.y); }
      void main(){
        vec2 c = vUv - 0.5; float d = dot(c,c);
        // 镜头畸变：以冲击点为中心的桶形鼓出（uDist>0）/ 回弹（<0）
        vec2 q = vUv - uCenter; float r2 = dot(q, q);
        vec2 uv = uCenter + q * (1. - uDist * (r2 * 1.6 - 0.12));
        vec2 o = c * d * uCA * 4.;
        vec3 col = vec3(0.);
        // 径向冲击模糊：沿冲击点放射方向取 8 个样本
        float tot = 0.;
        for (int i = 0; i < 8; i++) {
          float f = float(i) / 7.;
          vec2 u2 = uCenter + (uv - uCenter) * (1. - uZoomBlur * f);
          float w = 1. - f * 0.6;
          col += w * vec3(texture2D(tDiffuse, u2 - o).r, texture2D(tDiffuse, u2).g, texture2D(tDiffuse, u2 + o).b);
          tot += w;
        }
        col /= tot;
        col *= uExpo;
        col = col + uLift * (1. - col);
        col *= 1. - uVig * smoothstep(0.12, 0.62, d * 1.6);
        col += (hash(vUv * 1920. + uSeed) - 0.5) * uGrain;
        col = mix(col, vec3(1.), uFlash);
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  composer.addPass(lens);

  // ---------- 镜头前 HUD：字幕在实体视角下“走出屏幕”，与屏幕内字幕同一设计 ----------
  const hudCanvas = document.createElement('canvas');
  hudCanvas.width = W; hudCanvas.height = H;
  const hudTex = new THREE.CanvasTexture(hudCanvas);
  hudTex.colorSpace = THREE.SRGBColorSpace;
  const hud = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tHud: { value: hudTex }, uOn: { value: 0 } },
    vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tDiffuse, tHud; uniform float uOn; varying vec2 vUv;
      void main(){
        vec4 base = texture2D(tDiffuse, vUv);
        vec4 h = texture2D(tHud, vUv);
        h.rgb = pow(h.rgb, vec3(1.0));
        gl_FragColor = vec4(mix(base.rgb, h.rgb, h.a * uOn), 1.);
      }`,
  });
  hud.uniforms.tHud.value = hudTex; // ShaderPass 会克隆 uniforms（包括纹理），这里指回原纹理才能逐帧更新
  composer.addPass(hud);

  // ---------- 玻璃裂纹层（独立网格，位于玻璃反光之前） ----------
  const crackCanvas = document.createElement('canvas');
  crackCanvas.width = W; crackCanvas.height = H;
  const crackTex = new THREE.CanvasTexture(crackCanvas);
  crackTex.colorSpace = THREE.SRGBColorSpace;
  const crack = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, toneMapped: false }));
  crack.position.z = 0.0009; crack.renderOrder = 3; crack.visible = false;
  monitor.add(crack);

  return { renderer, scene, camera, screen, screenCanvas, screenTex, optics, glass, monitor, desk, mouse, screenLight, amb, breakout, composer, bloom, lens, hud, hudCanvas, hudTex, crack, crackCanvas, crackTex };
}

// 屏幕坐标（逻辑像素 1920×1080）→ 屏幕平面上的局部坐标（米）
export const px2m = (x, y) => new THREE.Vector3((x / W - 0.5) * SW, (0.5 - y / H) * SH, 0);

// 让相机正对屏幕并恰好铺满画面（"录屏视角"）；over>1 时略微裁掉边框
export function captureCam(camera, over = 1.0) {
  const d = (SH / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / over;
  return d;
}

// 破屏网格：把一张立绘做成可按深度隆起的细分平面
// 屏幕上的点 P(x,y) 在深度 d 处的顶点 V = C0 + (P - C0) * (C0.z - d) / C0.z
// C0 为参考视点（正对屏幕的录屏相机），因此从正面看与屏幕上的原图完全重合，侧面看则显出真实纵深
export function makeBreakoutMesh(tex, rectPx, depthFn, C0, seg = 96, maskFn = null, layer = 0) {
  const geo = new THREE.PlaneGeometry(1, 1, seg, Math.round(seg * rectPx.h / rectPx.w));
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  const base = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) { base[i * 2] = uv.getX(i); base[i * 2 + 1] = uv.getY(i); }
  // 每个顶点记录：屏幕像素坐标 aPx、前浮深度 aD
  // 片元着色器：仍贴在屏幕上的部分（aD 很小）只在裁切区内显示；已浮出玻璃的部分不受裁切
  const aPx = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
  const aD = new THREE.BufferAttribute(new Float32Array(pos.count), 1);
  const aM = new THREE.BufferAttribute(new Float32Array(pos.count), 1);
  geo.setAttribute('aPx', aPx); geo.setAttribute('aD', aD); geo.setAttribute('aM', aM);
  // 分层蒙版：layer 0 = 身体层（挖掉手），layer 1 = 手掌层（只留手）。蒙版与几何无关，因此绝不拉伸
  for (let i = 0; i < pos.count; i++) aM.setX(i, maskFn ? maskFn(base[i * 2], 1 - base[i * 2 + 1]) : 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, uClip: { value: new THREE.Vector4(0, 0, 1920, 1080) }, uFeather: { value: 10 }, uRim: { value: 0 }, uRimCol: { value: new THREE.Color('#ffd59a') }, uBright: { value: 1 }, uDmax: { value: 0.075 }, uLayer: { value: layer } },
    vertexShader: /* glsl */`
      attribute vec2 aPx; attribute float aD; attribute float aM; varying vec2 vUv; varying vec2 vPx; varying float vD; varying float vM;
      void main(){ vUv = uv; vPx = aPx; vD = aD; vM = aM; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D map; uniform vec4 uClip; uniform float uFeather, uRim, uBright, uDmax, uLayer; uniform vec3 uRimCol;
      varying vec2 vUv; varying vec2 vPx; varying float vD; varying float vM;
      void main(){
        vec4 c = texture2D(map, vUv);
        // 到裁切框的有符号距离（像素）
        vec2 lo = vPx - uClip.xy, hi = uClip.zw - vPx;
        float inside = min(min(lo.x, lo.y), min(hi.x, hi.y));
        float clipA = smoothstep(-uFeather, 0., inside);
        float out_ = smoothstep(0.004, 0.02, vD);           // 越过玻璃的程度
        float lm = uLayer > 0.5 ? vM : 1. - vM;
        float a = c.a * max(clipA, out_) * lm;
        if (a < 0.04) discard;
        // 越出屏幕的部分被屏幕从背后照亮：边缘一圈暖色轮廓光
        float edge = max(1. - smoothstep(0.35, 0.95, c.a), uLayer > 0.5 ? 1. - smoothstep(0.55, 1.0, vM) : 0.);
        vec3 col = c.rgb * uBright + uRimCol * uRim * out_ * (0.25 + edge);
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: true, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 1;
  mesh.userData.update = (rect, depthScale = 1, ref = C0) => {
    for (let i = 0; i < pos.count; i++) {
      const u = base[i * 2], v = base[i * 2 + 1];
      const sx = rect.x + u * rect.w, sy = rect.y + (1 - v) * rect.h;
      const P = px2m(sx, sy);
      const dd = depthFn(u, 1 - v) * depthScale;
      const d = 0.00012 + dd;
      const k = (ref.z - d) / ref.z;
      pos.setXYZ(i, ref.x + (P.x - ref.x) * k, ref.y + (P.y - ref.y) * k, d);
      aPx.setXY(i, sx, sy); aD.setX(i, dd);
    }
    pos.needsUpdate = true; aPx.needsUpdate = true; aD.needsUpdate = true;
    geo.computeBoundingSphere();
  };
  mesh.userData.update(rectPx, 0);
  return mesh;
}
