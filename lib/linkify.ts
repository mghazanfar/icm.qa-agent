// Finds web addresses inside a piece of text (used by the LinkText component).
// Recognised: http(s)://... and addresses that start with www. or look like host.tld/path (for example secure.ic.com/en/Account/Register), and bare domains that end in .com, .net, .org, .eu, .bs, .ke, .au, .cn or .jp.
const URL_RE = /(https?:\/\/[^\s"'<>]+|(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\/[^\s"'<>]*|www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|eu|bs|ke|au|cn|jp)(?![a-z0-9./-]))/gi;
const TRAIL_RE = /[.,;:!?)\]}'"…]+$/;

export type Part = { text: string; url?: string };

/** Splits text into plain parts and address parts. Trailing punctuation stays outside the address. */
export function splitUrls(input: string): Part[] {
  const parts: Part[] = [];
  let last = 0;
  for (const m of input.matchAll(URL_RE)) {
    const start = m.index ?? 0;
    let raw = m[0];
    const trail = raw.match(TRAIL_RE)?.[0] ?? "";
    if (trail) raw = raw.slice(0, raw.length - trail.length);
    if (!raw || /^\d+(\.\d+)*\//.test(raw)) continue; // "1.5/..." is not an address
    if (start > last) parts.push({ text: input.slice(last, start) });
    parts.push({ text: raw, url: /^https?:\/\//i.test(raw) ? raw : `https://${raw}` });
    last = start + raw.length;
  }
  if (last < input.length) parts.push({ text: input.slice(last) });
  return parts;
}

