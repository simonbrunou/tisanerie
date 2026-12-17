import type { ImageMetadata } from 'astro';

const artwork = import.meta.glob<ImageMetadata>('/src/assets/{herbs,needs}/*.webp', {
  eager: true,
  import: 'default',
});

export function illustration(collection: 'herbs' | 'needs', id: string): ImageMetadata | undefined {
  return artwork[`/src/assets/${collection}/${id}.webp`];
}
