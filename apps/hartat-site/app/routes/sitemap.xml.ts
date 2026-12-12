import type { Post } from "@hartat/types/posts";
import type { Route } from "./+types/sitemap.xml";
import { createApiClient } from "@/lib/api";
import { cloudflareContext } from "@/lib/cloudflare.server";

const CANONICAL_ORIGIN = "https://hartat.com.br";
const PAGE_LIMIT = 100;

interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq?: string;
  priority?: string;
}

const STATIC_ENTRIES: SitemapEntry[] = [
  { loc: `${CANONICAL_ORIGIN}/`, changefreq: "weekly", priority: "1.0" },
  { loc: `${CANONICAL_ORIGIN}/sobre`, changefreq: "monthly", priority: "0.8" },
  { loc: `${CANONICAL_ORIGIN}/postagens`, changefreq: "daily", priority: "0.9" },
  { loc: `${CANONICAL_ORIGIN}/programacao`, changefreq: "weekly", priority: "0.9" },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatLastMod(value?: string): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

function renderUrlEntry(entry: SitemapEntry): string {
  const parts = [`<loc>${escapeXml(entry.loc)}</loc>`];
  if (entry.lastmod) parts.push(`<lastmod>${entry.lastmod}</lastmod>`);
  if (entry.changefreq) parts.push(`<changefreq>${entry.changefreq}</changefreq>`);
  if (entry.priority) parts.push(`<priority>${entry.priority}</priority>`);
  return `  <url>\n    ${parts.join("\n    ")}\n  </url>`;
}

async function fetchAllPosts(
  api: ReturnType<typeof createApiClient>,
): Promise<Post[]> {
  const allPosts: Post[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_LIMIT),
      sort: "date",
      order: "desc",
    });
    const res = await api.getPosts(params);
    const batch = res.data?.posts ?? [];
    allPosts.push(...batch);
    totalPages = res.data?.pagination?.totalPages ?? 1;
    if (batch.length === 0) break;
    page += 1;
  }

  return allPosts;
}

export async function loader({ context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const api = createApiClient(env.API_URL, env.API);

  const entries: SitemapEntry[] = [...STATIC_ENTRIES];
  let degraded = false;

  try {
    const posts = await fetchAllPosts(api);
    for (const post of posts) {
      entries.push({
        loc: `${CANONICAL_ORIGIN}/postagens/${encodeURIComponent(post.slug)}`,
        lastmod: formatLastMod(post.updatedAt || post.createdAt),
        changefreq: "monthly",
        priority: "0.7",
      });
    }
  } catch (err) {
    degraded = true;
    console.error("[sitemap.xml] Failed to fetch posts:", err);
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(renderUrlEntry),
    "</urlset>",
    "",
  ].join("\n");

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": degraded ? "no-store" : "public, max-age=3600",
    },
  });
}
