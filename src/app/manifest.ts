import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CINEVEXIA',
    short_name: 'Cinevexia',
    description: 'Discover and stream OTT movies and TV shows with IMDb and Rotten Tomatoes ratings.',
    start_url: '/',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#e50914',
    icons: [
      {
        src: '/cinevexia-logo.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
