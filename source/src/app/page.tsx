import type { Metadata } from 'next';
import { ProbabilityPage } from '@/components/probability-page';

export const metadata: Metadata = {
  title: '下一站，概率 | 从等公交到集卡的六幕互动课',
  description: '从每天等公交开始，亲手理解优惠券收集、无记忆性与检查悖论。',
  openGraph: {
    title: '下一站，概率 | 从等公交到集卡的六幕互动课',
    description: '从每天等公交开始，亲手理解优惠券收集、无记忆性与检查悖论。',
    type: 'website',
    locale: 'zh_CN',
    siteName: '下一站，概率',
  },
  twitter: {
    card: 'summary_large_image',
    title: '下一站，概率 | 从等公交到集卡的六幕互动课',
    description: '从每天等公交开始，亲手理解优惠券收集、无记忆性与检查悖论。',
  },
};

const courseJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Course',
  name: '下一站，概率',
  description: '从每天等公交开始，亲手理解优惠券收集、无记忆性与检查悖论的六幕互动概率课。',
  inLanguage: 'zh-CN',
  learningResourceType: 'Interactive course',
  about: [
    '无记忆性',
    '优惠券收集问题',
    '检查悖论',
    '独立指数竞争',
    '尾概率积分',
  ],
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(courseJsonLd) }} />
      <ProbabilityPage />
    </>
  );
}
