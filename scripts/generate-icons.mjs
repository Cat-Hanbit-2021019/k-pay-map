import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const PUBLIC_DIR = path.join(process.cwd(), 'public');
const SVG_PATH = path.join(PUBLIC_DIR, 'icon.svg');

const TARGETS = [
  { filename: 'apple-touch-icon.png', size: 180 },
  { filename: 'icon-192.png', size: 192 },
  { filename: 'icon-512.png', size: 512 },
];

async function generateIcons() {
  if (!fs.existsSync(SVG_PATH)) {
    console.error('❌ public/icon.svg 파일을 찾을 수 없습니다.');
    process.exit(1);
  }

  const rawSvg = fs.readFileSync(SVG_PATH, 'utf8');

  // 1) 첫 번째 배경 <rect>의 fill 색상 추출 (없으면 기본 다크 차콜 #1c1917)
  const bgMatch = rawSvg.match(/<rect[^>]*fill=["']([^"']+)["']/i);
  const bgColor = bgMatch?.[1] ?? '#1c1917';

  // 2) 첫 번째 배경 <rect>의 rx, ry 속성을 제거해 직각 정사각형으로 변환
  const squareSvg = rawSvg.replace(/<rect\b([^>]*)>/i, (_match, attrs) => {
    const cleaned = attrs
      .replace(/\s+rx=["'][^"']*["']/gi, '')
      .replace(/\s+ry=["'][^"']*["']/gi, '');
    return `<rect${cleaned}>`;
  });

  const svgBuffer = Buffer.from(squareSvg, 'utf8');

  for (const { filename, size } of TARGETS) {
    const outPath = path.join(PUBLIC_DIR, filename);

    await sharp(svgBuffer, { density: 384 })
      .resize(size, size, { fit: 'contain', background: bgColor })
      .flatten({ background: bgColor })
      .png({ quality: 100, compressionLevel: 9 })
      .toFile(outPath);

    console.log(`✅ 생성 완료: public/${filename} (${size}x${size})`);
  }
}

generateIcons().catch((err) => {
  console.error('❌ 아이콘 생성 실패:', err);
  process.exit(1);
});