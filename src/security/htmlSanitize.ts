/**
 * Strict DOM-based Rich Text HTML Sanitizer
 * Preserves formatting (bold, italic, headings, lists, links, tables, code, inline styles)
 * while stripping all scripts, event handlers, and unsafe URLs.
 */

const ALLOWED_TAGS = new Set([
  'P', 'BR', 'DIV', 'SPAN', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE',
  'A', 'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD',
  'HR', 'SUB', 'SUP', 'MARK', 'FONT',
]);

const ALLOWED_STYLE_PROPS = new Set([
  'color',
  'background-color',
  'font-weight',
  'font-style',
  'font-size',
  'font-family',
  'text-decoration',
  'text-align',
  'white-space',
  'line-height',
  'padding',
  'padding-left',
  'margin',
  'border',
  'border-collapse',
  'list-style-type',
]);

function sanitizeStyle(rawStyle: string): string {
  const safeParts: string[] = [];
  for (const decl of rawStyle.split(';')) {
    const idx = decl.indexOf(':');
    if (idx === -1) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const val = decl.slice(idx + 1).trim();
    if (!ALLOWED_STYLE_PROPS.has(prop)) continue;
    const lowerVal = val.toLowerCase();
    if (
      lowerVal.includes('expression(') ||
      lowerVal.includes('javascript:') ||
      lowerVal.includes('url(')
    ) {
      continue;
    }
    safeParts.push(`${prop}: ${val}`);
  }
  return safeParts.join('; ');
}

function sanitizeNode(node: Node): void {
  const children = Array.from(node.childNodes);
  for (const child of children) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as HTMLElement;
      const tag = el.tagName.toUpperCase();

      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED' || tag === 'FORM') {
        el.remove();
        continue;
      }

      if (!ALLOWED_TAGS.has(tag)) {
        // Unwrap disallowed container tags while keeping their text/safe children
        sanitizeNode(el);
        while (el.firstChild) {
          node.insertBefore(el.firstChild, el);
        }
        el.remove();
        continue;
      }

      // Clean attributes
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on')) {
          el.removeAttribute(attr.name);
        } else if (name === 'style') {
          const cleaned = sanitizeStyle(attr.value);
          if (cleaned) el.setAttribute('style', cleaned);
          else el.removeAttribute('style');
        } else if (tag === 'A' && name === 'href') {
          const href = attr.value.trim();
          if (!/^https?:\/\//i.test(href) && !/^mailto:/i.test(href)) {
            el.removeAttribute('href');
          } else {
            el.setAttribute('target', '_blank');
            el.setAttribute('rel', 'noopener noreferrer');
          }
        } else if (tag === 'FONT' && (name === 'color' || name === 'face' || name === 'size')) {
          // Keep safe legacy <font> attributes often emitted by Word/Docs paste
        } else if ((tag === 'TD' || tag === 'TH') && (name === 'colspan' || name === 'rowspan')) {
          // Keep table cell spans
        } else {
          el.removeAttribute(attr.name);
        }
      }

      sanitizeNode(el);
    } else if (child.nodeType === Node.COMMENT_NODE) {
      child.remove();
    }
  }
}

export function sanitizeRichHtml(rawHtml: string): string {
  if (!rawHtml || typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
  sanitizeNode(doc.body);
  return doc.body.innerHTML;
}

export async function copyTextPreservingFormat(
  plainText: string,
  richHtml: string | null
): Promise<'rich' | 'plain'> {
  if (
    richHtml &&
    typeof ClipboardItem !== 'undefined' &&
    typeof navigator.clipboard?.write === 'function'
  ) {
    try {
      const item = new ClipboardItem({
        'text/html': new Blob([richHtml], { type: 'text/html' }),
        'text/plain': new Blob([plainText], { type: 'text/plain' }),
      });
      await navigator.clipboard.write([item]);
      return 'rich';
    } catch {
      // Fallback to plain text if browser blocks text/html clipboard write
    }
  }
  await navigator.clipboard.writeText(plainText);
  return 'plain';
}
