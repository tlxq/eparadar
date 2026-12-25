type TextPart = { text: string; url?: string };

const MAX_LINK_LENGTH = 2048;
const MAX_HOST_LENGTH = 253;
const MAX_LABEL_LENGTH = 63;
const LIKELY_LINK = /http|www\./i;
const TRAILING = '.,;:!?\'"»”’…*_>';
const CLOSERS: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

function isSpace(code: number) {
  return (
    code <= 32 ||
    code === 0x85 ||
    code === 0xa0 ||
    code === 0x1680 ||
    (code >= 0x2000 && code <= 0x200a) ||
    code === 0x2028 ||
    code === 0x2029 ||
    code === 0x202f ||
    code === 0x205f ||
    code === 0x3000
  );
}

function isHidden(code: number) {
  return (
    code < 0x20 ||
    (code >= 0x7f && code <= 0x9f) ||
    code === 0xad ||
    code === 0x061c ||
    (code >= 0x180b && code <= 0x180f) ||
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0x202a && code <= 0x202e) ||
    (code >= 0x2060 && code <= 0x206f) ||
    (code >= 0xfe00 && code <= 0xfe0f) ||
    code === 0xfeff ||
    (code >= 0xfff9 && code <= 0xfffb) ||
    code === 0xdb40
  );
}

function isAlnum(code: number) {
  return (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

function isForbiddenChar(code: number) {
  return code === 92 || code === 34 || code === 60 || code === 62 || code === 96;
}

function schemeLength(text: string, at: number): number {
  const first = text.charCodeAt(at) | 32;
  if (first === 104) {
    const head = text.slice(at, at + 8).toLowerCase();
    if (head === 'https://') return 8;
    if (head.startsWith('http://')) return 7;
    return 0;
  }
  return 0;
}

function startsWww(text: string, at: number) {
  return (text.charCodeAt(at) | 32) === 119 && text.slice(at, at + 4).toLowerCase() === 'www.';
}

function trimEnd(text: string, start: number, end: number): number {
  let e = end;
  while (e > start) {
    const ch = text[e - 1];
    if (TRAILING.includes(ch)) {
      e--;
      continue;
    }
    const opener = CLOSERS[ch];
    if (opener) {
      let opens = 0;
      let closes = 0;
      for (let i = start; i < e; i++) {
        if (text[i] === opener) opens++;
        else if (text[i] === ch) closes++;
      }
      if (closes > opens) {
        e--;
        continue;
      }
    }
    break;
  }
  return e;
}

function validHost(host: string, minLabels: number): boolean {
  if (host.length === 0 || host.length > MAX_HOST_LENGTH) return false;
  const labels = host.split('.');
  if (labels.length < minLabels) return false;
  for (const label of labels) {
    if (label.length === 0 || label.length > MAX_LABEL_LENGTH) return false;
    if (label[0] === '-' || label[label.length - 1] === '-') return false;
    if (label.slice(0, 4).toLowerCase() === 'xn--') return false;
    for (let i = 0; i < label.length; i++) {
      const code = label.charCodeAt(i);
      if (!isAlnum(code) && code !== 45) return false;
    }
  }
  const tld = labels[labels.length - 1].charCodeAt(0) | 32;
  return tld >= 97 && tld <= 122 && labels[labels.length - 1].length >= 2;
}

function toUrl(candidate: string, withScheme: boolean): string | null {
  for (let i = 0; i < candidate.length; i++) {
    const code = candidate.charCodeAt(i);
    if (isHidden(code) || isSpace(code) || isForbiddenChar(code)) return null;
  }
  const url = withScheme ? candidate : `https://${candidate}`;
  const rest = url.slice(url.indexOf('//') + 2);
  let authorityEnd = rest.length;
  for (let i = 0; i < rest.length; i++) {
    const ch = rest[i];
    if (ch === '/' || ch === '?' || ch === '#') {
      authorityEnd = i;
      break;
    }
  }
  const authority = rest.slice(0, authorityEnd);
  if (authority.includes('@')) return null;
  const colon = authority.indexOf(':');
  let host = authority;
  if (colon !== -1) {
    host = authority.slice(0, colon);
    const port = authority.slice(colon + 1);
    if (!/^[0-9]{1,5}$/.test(port)) return null;
  }
  return validHost(host, withScheme ? 2 : 3) ? url : null;
}

function findStart(text: string, from: number, to: number): number {
  for (let p = from; p < to; p++) {
    const first = text.charCodeAt(p) | 32;
    if (first !== 104 && first !== 119) continue;
    if (p > from && isAlnum(text.charCodeAt(p - 1))) continue;
    if (schemeLength(text, p) > 0 || startsWww(text, p)) return p;
  }
  return -1;
}

export function linksIn(text: string): string[] {
  return [...new Set(splitLinks(text).flatMap((part) => (part.url ? [part.url] : [])))];
}

export function splitLinks(text: string): TextPart[] {
  if (!LIKELY_LINK.test(text)) return [{ text }];
  const parts: TextPart[] = [];
  const n = text.length;
  let plainStart = 0;
  let i = 0;
  while (i < n) {
    if (isSpace(text.charCodeAt(i))) {
      i++;
      continue;
    }
    let tokenEnd = i;
    while (tokenEnd < n && !isSpace(text.charCodeAt(tokenEnd))) tokenEnd++;
    const start = findStart(text, i, tokenEnd);
    if (start !== -1 && tokenEnd - start <= MAX_LINK_LENGTH) {
      const end = trimEnd(text, start, tokenEnd);
      const candidate = text.slice(start, end);
      const url = toUrl(candidate, schemeLength(text, start) > 0);
      if (url) {
        if (start > plainStart) parts.push({ text: text.slice(plainStart, start) });
        parts.push({ text: candidate, url });
        plainStart = end;
      }
    }
    i = tokenEnd;
  }
  if (plainStart < n) parts.push({ text: text.slice(plainStart) });
  return parts;
}
