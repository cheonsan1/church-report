import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '천산중앙교회 사역보고서',
    short_name: '사역보고서',
    description: '주일학교·교구·소그룹 사역보고서 제출 및 조회 시스템',
    start_url: '/',
    display: 'standalone',
    background_color: '#f5f6fa',
    theme_color: '#1e3a5f',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
