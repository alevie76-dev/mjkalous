import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'>;

/** URL slug for a post: its `slug` field if set, else the filename without its YYYY-MM-DD- prefix. */
export function postSlug(post: Post): string {
  return post.data.slug ?? post.id.replace(/^\d{4}-\d{2}-\d{2}-/, '');
}

export function postUrl(post: Post): string {
  return `/blog/${postSlug(post)}`;
}

export function categorySlug(category: string): string {
  return category
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Today's calendar day in Montana, as YYYY-MM-DD. */
function todayInMontana(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Denver' });
}

/** True for a post dated after today: it has a page but isn't listed anywhere yet. */
export function isScheduled(post: Post): boolean {
  // Dates are stored as calendar days at UTC midnight, so the ISO date is the day itself.
  return post.data.date.toISOString().slice(0, 10) > todayInMontana();
}

const newestFirst = (a: Post, b: Post) => b.data.date.valueOf() - a.data.date.valueOf();

/**
 * Posts that get their own page, newest first: everything but drafts, including
 * scheduled posts, so their links work ahead of time (e.g. in scheduled Facebook posts).
 * Drafts are hidden in production builds only.
 */
export async function getPostPages(): Promise<Post[]> {
  const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort(newestFirst);
}

/**
 * Published posts for lists, feeds and "related" links, newest first. In production builds,
 * scheduled posts are left out until their date; the daily rebuild
 * (.github/workflows/daily-rebuild.yml) lists them that morning. They are still in the
 * sitemap from the start, so Google can find them early.
 */
export async function getPosts(): Promise<Post[]> {
  const posts = await getPostPages();
  return import.meta.env.DEV ? posts : posts.filter((post) => !isScheduled(post));
}

/** Categories that actually have posts, with counts, in first-seen order. */
export function categoriesWithCounts(posts: Post[]): { name: string; slug: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const c of post.data.categories) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  return [...counts].map(([name, count]) => ({ name, slug: categorySlug(name), count }));
}

export function formatDate(date: Date): string {
  // Dates are stored as calendar days; format in UTC so they never shift a day.
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

/** Excerpt from frontmatter, falling back to the first ~160 chars of the body. */
export function postExcerpt(post: Post, max = 160): string {
  if (post.data.excerpt) return post.data.excerpt;
  const text = (post.body ?? '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, '')}…` : text;
}
