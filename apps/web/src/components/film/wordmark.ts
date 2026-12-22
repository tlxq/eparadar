import wordmark from '@eparadar/theme/assets/wordmark.svg?raw';

const [letters, tri] = [...wordmark.matchAll(/\sd=(\W)(.+?)\1/g)].map((m) => m[2]);
if (!letters || !tri) throw new Error('wordmark.svg no longer has the letters and triangle paths');

export { wordmark, letters, tri };
export const TRI_VIEWBOX = '1476 0 882 780';
