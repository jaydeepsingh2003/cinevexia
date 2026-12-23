import type { MetadataRoute } from 'next';

const BLOCKED_BOTS = [
  'Bytespider',
  'CCBot',
  'GPTBot',
  'ClaudeBot',
  'anthropic-ai',
  'Scrapy',
  'HTTrack',
  'AhrefsBot',
  'SemrushBot',
  'DotBot',
  'MJ12bot',
  'DataForSeoBot',
  'PetalBot',
  'BLEXBot',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: BLOCKED_BOTS,
        disallow: '/',
      },
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/watch-party/', '/profile/', '/social'],
      },
    ],
  };
}
