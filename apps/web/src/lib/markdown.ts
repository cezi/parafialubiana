// Krótki Markdown z pól panelu (np. punkt ogłoszeń: pogrubienie, kursywa, link) → HTML.
// Surowy HTML wpisany w panelu jest wyświetlany jako tekst, nie wykonywany.
import { Marked } from 'marked';

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapuj = (t: string) => t.replace(/[&<>"']/g, (z) => ESC[z]!);

const md = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    html({ text }) {
      return escapuj(text);
    },
    link({ href, title, tokens }) {
      const tekst = this.parser.parseInline(tokens);
      const bezpieczny = /^(https?:|mailto:|tel:|\/|#)/i.test(href) ? href : '#';
      const zewnetrzny = /^https?:/i.test(bezpieczny);
      return `<a href="${escapuj(bezpieczny)}"${title ? ` title="${escapuj(title)}"` : ''}${
        zewnetrzny ? ' rel="noopener"' : ''
      }>${tekst}</a>`;
    },
  },
});

/** Markdown jednego akapitu → HTML bez otaczającego <p>. */
export function markdownInline(tekst: string): string {
  return md.parseInline(tekst.trim(), { async: false }) as string;
}

/** Markdown wieloakapitowy (opisy wydarzeń, grup, strony) → HTML. */
export function markdownBlok(tekst: string): string {
  return md.parse(tekst.trim(), { async: false }) as string;
}
