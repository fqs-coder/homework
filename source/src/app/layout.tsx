import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '下一站，概率 | 互动科普',
  description: '一座公交站，六条线路，一堂可以亲手验证的概率课。',
};

export const viewport: Viewport = {
  themeColor: '#fff9ef',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
