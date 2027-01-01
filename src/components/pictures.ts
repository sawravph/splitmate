const urls = (files: Record<string, unknown>) => Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.\w+$/, ''), url as string]));
const faces = urls(import.meta.glob('../assets/faces/*.png', { eager: true, import: 'default' }));
const characters = urls(import.meta.glob('../assets/characters/*.png', { eager: true, import: 'default' }));
const photos = urls(import.meta.glob('../assets/photos/*.jpeg', { eager: true, import: 'default' }));

/** "arun", or "c03" for one of the sixteen characters. */
export const faceUrl = (key: string) => faces[key] ?? characters[key.replace(/^c/, '')] ?? characters['00'];
export const CHARACTERS = ['Quiff, green top', 'Long curls', 'Hijab', 'Short hair and beard', 'Bob with a fringe', 'Afro and goatee', 'Turban and beard', 'Curly bun and glasses', 'Grey hair and moustache', 'Braids', 'Bald with a beard', 'Grey bun and glasses', 'Straight hair', 'Locs and sunglasses', 'Shaved sides', 'Long wavy hair']
  .map((name, i) => ({ name, key: 'c' + String(i).padStart(2, '0') }));

export const PHOTOS = [
  { key: 'room', name: 'Room', alt: 'Bright living room with a blue sofa, plants and a chair by the window' },
  { key: 'beach', name: 'Beach', alt: 'Two loungers under a beach umbrella by the sea' },
  { key: 'cinema', name: 'Cinema', alt: 'Rows of red cinema seats' },
];
export const photoUrl = (key: string | null, size: '' | '-thumb' | '-tall' = '') => photos[(key ?? 'room') + size] ?? photos[key ?? 'room'];
export const photoAlt = (key: string | null) => PHOTOS.find((p) => p.key === (key ?? 'room'))?.alt ?? '';
