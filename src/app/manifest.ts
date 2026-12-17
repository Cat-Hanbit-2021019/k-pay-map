import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'K-Pay Map — Korea Tourist Payment Map',
    short_name: 'K-Pay Map',
    description:
      '해외카드 및 애플페이 결제 가능 매장 실시간 크라우드소싱 지도',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f8f6f1',
    theme_color: '#1c1917',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}