const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'h2',
  'h3',
  'blockquote',
  'ul',
  'ol',
  'li',
  'hr',
  'div',
  'span',
]);

const ALLOWED_TEXT_ALIGN = new Set(['left', 'center', 'right', 'justify']);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function paragraphsToHtml(paragraphs: string[]): string {
  if (!paragraphs || paragraphs.length === 0) return '<p></p>';
  return paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
}

function cleanNode(node: Node, doc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return doc.createTextNode(node.textContent ?? '');
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object') {
    return null;
  }

  if (!ALLOWED_TAGS.has(tag)) {
    const fragment = doc.createDocumentFragment();
    for (const child of Array.from(el.childNodes)) {
      const cleanedChild = cleanNode(child, doc);
      if (cleanedChild) fragment.appendChild(cleanedChild);
    }
    return fragment;
  }

  const normalizedTag = tag === 'b' ? 'strong' : tag === 'i' ? 'em' : tag === 'strike' ? 's' : tag;
  const cleanEl = doc.createElement(normalizedTag);

  // Hanya izinkan style text-align yang valid
  const align = el.style?.textAlign?.trim().toLowerCase();
  if (align && ALLOWED_TEXT_ALIGN.has(align)) {
    cleanEl.style.textAlign = align;
  }

  for (const child of Array.from(el.childNodes)) {
    const cleanedChild = cleanNode(child, doc);
    if (cleanedChild) cleanEl.appendChild(cleanedChild);
  }

  return cleanEl;
}

export function sanitizeRichHtml(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') {
    return html;
  }

  const parser = new DOMParser();
  const parsed = parser.parseFromString(html, 'text/html');
  const outDoc = document.implementation.createHTMLDocument('');
  const wrapper = outDoc.createElement('div');

  for (const child of Array.from(parsed.body.childNodes)) {
    const cleaned = cleanNode(child, outDoc);
    if (cleaned) wrapper.appendChild(cleaned);
  }

  return wrapper.innerHTML;
}

export function htmlToPlainParagraphs(html: string): string[] {
  if (!html) return [];
  if (typeof DOMParser === 'undefined') {
    return html
      .replace(/<[^>]+>/g, '\n')
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const blockNodes = doc.body.querySelectorAll('p, h2, h3, blockquote, li, div');

  const lines: string[] = [];
  if (blockNodes.length === 0) {
    const text = (doc.body.textContent ?? '').trim();
    if (text) return [text];
    return [];
  }

  blockNodes.forEach((node) => {
    // Hindari duplikasi nested block
    if (node.querySelector('p, h2, h3, blockquote, li, div')) return;
    const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (text) lines.push(text);
  });

  if (lines.length === 0) {
    const fallback = (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (fallback) lines.push(fallback);
  }

  return lines;
}

export function countTextMetrics(html: string): {
  words: number;
  chars: number;
  readMinutes: number;
} {
  let plain = html;
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    plain = doc.body.textContent ?? '';
  } else {
    plain = html.replace(/<[^>]+>/g, ' ');
  }

  const normalized = plain.replace(/\u00a0/g, ' ').trim();
  const chars = normalized.length;
  const words = normalized ? normalized.split(/\s+/).filter(Boolean).length : 0;
  const readMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));

  return { words, chars, readMinutes };
}
