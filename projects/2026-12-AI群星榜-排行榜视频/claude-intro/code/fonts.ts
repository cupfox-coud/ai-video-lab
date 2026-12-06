// 开场专用的衬线字体（OFL，本地文件在 public/fonts/）。与 src/fonts.ts 分开加载，不动主面板的字体表。
import { continueRender, delayRender, staticFile } from 'remotion';

const FACES: [family: string, file: string, weight: string, style: string][] = [
  ['Cormorant Garamond', 'CormorantGaramond-VF.ttf', '300 700', 'normal'],
  ['Cormorant Garamond', 'CormorantGaramond-Italic-VF.ttf', '300 700', 'italic'],
  ['Noto Serif SC', 'NotoSerifSC-VF.ttf', '200 900', 'normal'],
];

export const FONT_INTRO = {
  serif: '"Cormorant Garamond", "Noto Serif SC", serif',
  serifZh: '"Noto Serif SC", "Cormorant Garamond", serif',
  mono: '"JetBrains Mono", "Noto Sans SC", monospace',
};

let started = false;
export const loadIntroFonts = () => {
  if (started || typeof document === 'undefined') return;
  started = true;
  const handle = delayRender('loading intro fonts');
  Promise.all(
    FACES.map(([family, file, weight, style]) => {
      const f = new FontFace(family, `url(${staticFile(`fonts/${file}`)}) format('truetype')`, { weight, style });
      document.fonts.add(f);
      return f.load();
    }),
  )
    .then(() => continueRender(handle))
    .catch((e) => { console.error('intro font load failed', e); continueRender(handle); });
};
