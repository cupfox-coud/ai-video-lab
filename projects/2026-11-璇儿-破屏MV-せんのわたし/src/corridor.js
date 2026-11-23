// 「せんのわたし」：她的线稿与歌词文字层被复制成一条由上千层玻璃片组成的走廊，镜头高速穿行
// 「ひとつになれ」：所有层沿纵深坍缩回同一张（collapse → 1）
// 独立 WebGL 渲染器；输出作为屏幕内容画到屏幕画布上
import * as THREE from '../vendor/three.module.js';
import { PAL, FONT } from './config.js';
import { rng } from './util.js';

export function createCorridor(lineImg, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#161d1c');
  scene.fog = new THREE.Fog('#161d1c', 300, 3200);
  const camera = new THREE.PerspectiveCamera(42, w / h, 1, 20000);

  // 线稿层：只取线稿的 alpha，染成骨白；被选中的“原本”那一层染成暗红
  const lineTex = new THREE.Texture(lineImg); lineTex.colorSpace = THREE.SRGBColorSpace; lineTex.anisotropy = 8; lineTex.needsUpdate = true;
  const sheetMat = (color, op) => new THREE.ShaderMaterial({
    uniforms: { map: { value: lineTex }, uColor: { value: new THREE.Color(color) }, uOp: { value: op }, fogColor: { value: scene.fog.color }, fogNear: { value: scene.fog.near }, fogFar: { value: scene.fog.far } },
    vertexShader: /* glsl */`varying vec2 vUv; varying float vFog; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vFog = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`uniform sampler2D map; uniform vec3 uColor, fogColor; uniform float uOp, fogNear, fogFar; varying vec2 vUv; varying float vFog;
      void main(){ float a = texture2D(map, vUv).a * uOp; float f = smoothstep(fogNear, fogFar, vFog); a *= 1. - f; if (a < 0.01) discard; gl_FragColor = vec4(uColor, a); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const PW = 1664 * 1.16, PH = 928 * 1.16;   // 与 A 镜头全屏铺放尺寸一致（单位：像素）
  const N = 42;
  const R = rng(9);
  const sheets = [];
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group();
    const isText = i % 3 === 1;
    const isOrig = i === 0;
    let m;
    if (isText) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 2048;
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      m = new THREE.Mesh(new THREE.PlaneGeometry(PH * 0.25, PH), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true }));
      m.userData = { c, t };
      m.position.x = (R() < 0.5 ? -1 : 1) * PW * (0.18 + R() * 0.2);
    } else {
      m = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), sheetMat(isOrig ? PAL.red : PAL.bone, isOrig ? 1 : 0.55));
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ color: '#cfe0dc', transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide, fog: true }));
      glass.position.z = -2; g.add(glass); g.userData_glass = glass;
    }
    g.add(m);
    // 每层的包围框：玻璃片的边
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(isText ? PH * 0.25 : PW, PH)), new THREE.LineBasicMaterial({ color: isOrig ? PAL.red : PAL.bone, transparent: true, opacity: isOrig ? 0.9 : 0.22, fog: true }));
    frame.position.copy(m.position);
    g.add(frame);
    g.userData = { isText, isOrig, rz: (R() - 0.5) * 0.12, ox: (R() - 0.5) * 120, oy: (R() - 0.5) * 80, mesh: m, frame };
    scene.add(g);
    sheets.push(g);
  }

  // ---- 三维光标：飞在镜头前方领路，刺穿每一层 ----
  const arrow = new THREE.Shape();
  [[0, 0], [0, -25], [6.2, -19.4], [10.4, -29], [14.6, -27.2], [10.5, -17.8], [18.6, -17.8]].forEach(([x, y], i) => (i ? arrow.lineTo(x, y) : arrow.moveTo(x, y)));
  arrow.closePath();
  const cur = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(arrow, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.35, bevelSegments: 5, curveSegments: 4 }),
    new THREE.MeshPhysicalMaterial({ color: '#f1e9de', roughness: 0.18, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.3, emissive: '#2a2220', emissiveIntensity: 0.35, fog: false }));
  const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(arrow, { depth: 1.3, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 1.0, bevelSegments: 3 }), new THREE.MeshStandardMaterial({ color: '#141918', roughness: 0.5, fog: false }));
  rim.position.z = 0.15;
  const dot = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 0.6), new THREE.MeshBasicMaterial({ color: PAL.red, fog: false }));
  dot.position.set(2.3, -5.3, 5.4);
  body.position.set(-6, 14, -2); rim.position.set(-6, 14, -1.8); dot.position.x -= 6; dot.position.y += 14;
  const inner = new THREE.Group();
  inner.add(rim, body);
  inner.rotation.set(Math.PI / 2, 0, -0.55);   // 箭头尖端（局部 (-0.5, 0.86)）转到 +z
  cur.add(inner);
  cur.scale.setScalar(5.5);
  scene.add(cur);
  scene.add(new THREE.AmbientLight('#9aa8a4', 1.4));
  const key = new THREE.DirectionalLight('#fff4e8', 2.2); key.position.set(-1, 1.5, 2); scene.add(key);
  // 每层一圈涟漪（刺穿处）
  const ripples = sheets.map((g) => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 96), new THREE.MeshBasicMaterial({ color: PAL.bone, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: true }));
    r.position.z = 1; g.add(r); return r;
  });

  // state: { depth: 层间距, camZ: 相机在走廊中的位置（0 = 第一层正前方）, collapse 0-1, roll, text: 已打出的文字, origAlpha }
  function render(st) {
    const gap = st.depth * (1 - st.collapse);
    sheets.forEach((g, i) => {
      const u = g.userData;
      g.position.set(u.ox * (1 - st.collapse), u.oy * (1 - st.collapse), -i * gap);
      g.rotation.z = u.rz * (1 - st.collapse) + st.roll * 0.15 * Math.sin(i * 0.7);
      if (u.isText) {
        const { c, t } = u.mesh.userData;
        const ctx = c.getContext('2d');
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.font = `800 380px ${FONT.lyric}`;
        ctx.fillStyle = PAL.bone; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        [...st.text].forEach((ch, k) => ctx.fillText(ch, 256, 40 + k * 330));
        t.needsUpdate = true;
        u.mesh.material.opacity = 0.9 * (1 - st.collapse);
        u.frame.material.opacity = 0.25 * (1 - st.collapse);
      } else if (!u.isOrig) {
        u.mesh.material.uniforms.uOp.value = 0.9 * (1 - st.collapse * 0.85);
        u.frame.material.opacity = 0.22 * (1 - st.collapse);
      } else {
        u.mesh.material.uniforms.uOp.value = 1;
      }
    });
    const D = (PH / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.98;
    camera.position.set(st.camX || 0, st.camY || 0, D - st.camZ);
    camera.rotation.set(0, st.yaw || 0, st.roll);
    // 光标：在镜头前方 ahead 处，略偏右下，轻微蛇行；face→1 时转身面向镜头并移到中央
    // 光标位置与朝向由镜头编排给出（世界坐标）：尖端始终沿飞行方向，转弯时侧倾
    const c = st.cursor;
    const [fx, fy, cz] = c.pos;
    cur.position.set(fx, fy, cz);
    cur.lookAt(c.look[0], c.look[1], c.look[2]);
    cur.rotateZ(c.bank || 0);
    cur.rotateX(-0.35);
    // 回程后半段：从“飞行姿态”平滑翻回“正对镜头的屏幕光标”姿态（抵消内层旋转 = 正面朝镜头、尖端朝左上）
    if (c.faceBlend > 0) {
      const qFace = inner.quaternion.clone().invert();
      cur.quaternion.slerp(qFace, c.faceBlend);
    }
    cur.scale.setScalar(6.4 * (1 - 0.18 * c.press));
    cur.visible = c.visible !== false;
    // 涟漪：光标越过某层后，该层在刺穿点泛起一圈扩散的环（由距离决定，确定性）
    sheets.forEach((g, i) => {
      const r = ripples[i];
      const passed = g.position.z - cz;              // >0 表示光标已穿过这一层
      const k = passed / 900;
      r.visible = passed > 0 && k < 1 && st.collapse < 0.5;
      if (!r.visible) return;
      r.position.set(fx - g.position.x, fy - g.position.y, 1);
      r.scale.setScalar(30 + 520 * Math.pow(k, 0.6));
      r.material.opacity = (1 - k) * 0.9;
      r.material.color.set(g.userData.isOrig ? PAL.red : PAL.bone);
    });
    renderer.render(scene, camera);
    return canvas;
  }
  return { render, canvas, D: () => (PH / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) };
}
