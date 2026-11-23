// Atelier 的“3D 图层视图”：把她的绘画图层（平涂 / 阴影 / 高光 / 线稿）与歌词文字图层沿纵深拉开
// 独立的 WebGL 渲染器，输出画到屏幕内容画布上——它是屏幕里的软件功能，不是屏幕外的现实
// 正面且 explode=0 时，与 2D 画布上的合成结果逐像素对齐
import * as THREE from '../vendor/three.module.js';
import { PAL, FONT } from './config.js';

export function createLayerViewer(imgs, vw, vh, scale = 1.5) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(vw * scale); canvas.height = Math.round(vh * scale);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(canvas.width, canvas.height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const fov = 26;
  const camera = new THREE.PerspectiveCamera(fov, vw / vh, 1, 20000);
  const D = (vh / 2) / Math.tan(THREE.MathUtils.degToRad(fov / 2)); // 正面时 1 世界单位 = 1 逻辑像素

  const tex = (src) => { const t = new THREE.Texture(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const stack = new THREE.Group(); scene.add(stack);

  // 图层：自下而上
  const defs = [
    { key: 'flat', name: '平涂', blend: THREE.NormalBlending },
    { key: 'shade', name: '阴影', blend: THREE.NormalBlending },
    { key: 'light', name: '高光', blend: THREE.AdditiveBlending },
    { key: 'line', name: '线稿', blend: THREE.NormalBlending },
    { key: 'orig', name: '璇儿（合并）', blend: THREE.NormalBlending },
  ];
  const layers = defs.map((d, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex(imgs[d.key]), transparent: true, depthWrite: false, depthTest: false, blending: d.blend, side: THREE.DoubleSide, toneMapped: false }));
    m.renderOrder = i;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.03), new THREE.MeshBasicMaterial({ color: '#cfd8d4', transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
    back.position.z = -0.5; back.renderOrder = i - 0.5;
    m.add(back);
    // 图层边界框：3D 视图里每层都有一圈细框，像真实软件里的图层包围盒
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.06, 1.03)), new THREE.LineBasicMaterial({ color: PAL.bone, transparent: true, opacity: 0, depthTest: false }));
    frame.renderOrder = 50;
    m.add(frame);
    stack.add(m);
    return { ...d, m, frame, back };
  });

  // 歌词文字图层（画布纹理，内容逐帧更新）
  const textLayers = [0, 1].map((i) => {
    const c = document.createElement('canvas'); c.width = 1400; c.height = 300;
    const t = tex(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false }));
    m.renderOrder = 20 + i;
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.06, 1.03)), new THREE.LineBasicMaterial({ color: PAL.red, transparent: true, opacity: 0, depthTest: false }));
    frame.renderOrder = 51; m.add(frame);
    stack.add(m);
    return { c, t, m, frame };
  });

  // state: { rect:{x,y,w,h} 立绘在视口中的位置, explode 0-1, yaw, pitch, dolly, orig 0-1 原图透明度, layerAlpha 0-1,
  //          texts:[{str, x, y, size, color, alpha, z}], frames 0-1, active }
  function render(st) {
    const { rect } = st;
    const cx = rect.x + rect.w / 2 - vw / 2, cy = -(rect.y + rect.h / 2 - vh / 2);
    const gap = 330 * st.explode;
    // 平涂在最下，其余层依次向观众靠近；合并原图层与线稿同深度
    const zs = [-2 * gap, -1 * gap, 0, 1.2 * gap, 1.2 * gap];
    layers.forEach((L, i) => {
      L.m.position.set(cx, cy, zs[i]);
      L.m.scale.set(rect.w, rect.h, 1);
      const a = L.key === 'orig' ? st.orig : st.layerAlpha;
      L.m.material.opacity = a;
      L.m.visible = a > 0.001;
      L.frame.material.opacity = st.frames * (L.key === 'orig' ? 0 : 0.7);
      L.back.material.opacity = st.frames * (L.key === 'orig' ? 0 : 0.05);
      L.frame.material.color.set(L.key === st.active ? PAL.red : PAL.bone);
    });
    textLayers.forEach((T, i) => {
      const d = st.texts[i];
      T.m.visible = !!d && d.alpha > 0;
      if (!T.m.visible) return;
      const c = T.c.getContext('2d');
      c.clearRect(0, 0, c.canvas.width, c.canvas.height);
      c.font = `800 ${d.size}px ${FONT.lyric}`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = d.color || PAL.bone;
      c.fillText(d.str, 700, 150);
      T.t.needsUpdate = true;
      T.m.material.opacity = d.alpha;
      const w = 1400 * d.scale, h = 300 * d.scale;
      T.m.scale.set(w, h, 1);
      T.m.position.set(d.x - vw / 2, -(d.y - vh / 2), (d.z ?? (2.4 + i)) * gap);
      T.frame.material.opacity = st.frames * 0.6;
    });
    // 相机：绕图层堆叠中心旋转；dolly < 1 推近
    // 支点：正面时为视口中心（与 2D 对齐），侧转时平滑移到堆叠中心，位置连续不跳变
    const R = D * (st.dolly ?? 1);
    const k = Math.min(1, Math.abs(st.yaw) * 2.5 + Math.abs(st.pitch) * 2.5);
    const px = cx * k, py = cy * k, pz = 0.25 * gap * k;   // 堆叠在纵深上的中点
    camera.position.set(px + Math.sin(st.yaw) * Math.cos(st.pitch) * R, py + Math.sin(st.pitch) * R, pz + Math.cos(st.yaw) * Math.cos(st.pitch) * R);
    camera.lookAt(px, py, pz);
    renderer.render(scene, camera);
    return canvas;
  }
  return { render, canvas };
}
