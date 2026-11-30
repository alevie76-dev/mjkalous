/**
 * Estimated reading time for a Markdown body, as shown on cards and article headers.
 * 238 words a minute is the average adult silent-reading speed; rounding up matches
 * Kit's estimate for the same letter (909 words → "4 min read").
 */
const WORDS_PER_MINUTE = 238;

export function wordCount(markdown = ''): number {
  const text = markdown
    .replace(/^---[\s\S]*?---/, '') // frontmatter, if present
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links → their text
    .replace(/<[^>]+>/g, ' ') // HTML tags
    .replace(/[#>*_`~|]/g, ' ');
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

export function readingMinutes(markdown = ''): number {
  return Math.max(1, Math.ceil(wordCount(markdown) / WORDS_PER_MINUTE));
}

export function readingTime(markdown = ''): string {
  return `${readingMinutes(markdown)} min read`;
}
