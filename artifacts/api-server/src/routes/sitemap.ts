import { Router, type IRouter } from "express";
import { db, examCategoriesTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

interface SitemapEntry {
  url: string;
  lastmod: string;
  changefreq: string;
  priority: string;
}

const STATIC_ROUTES: Array<{ path: string; changefreq: string; priority: string }> = [
  { path: "/",              changefreq: "daily",   priority: "1.0" },
  { path: "/exams",         changefreq: "daily",   priority: "0.9" },
  { path: "/mock-tests",    changefreq: "daily",   priority: "0.9" },
  { path: "/notes",         changefreq: "weekly",  priority: "0.8" },
  { path: "/leaderboard",   changefreq: "hourly",  priority: "0.7" },
  { path: "/pricing",       changefreq: "weekly",  priority: "0.8" },
  { path: "/login",         changefreq: "monthly", priority: "0.4" },
  { path: "/register",      changefreq: "monthly", priority: "0.5" },
];

function buildUrlTag(entry: SitemapEntry): string {
  return [
    "  <url>",
    `    <loc>${entry.url}</loc>`,
    `    <lastmod>${entry.lastmod}</lastmod>`,
    `    <changefreq>${entry.changefreq}</changefreq>`,
    `    <priority>${entry.priority}</priority>`,
    "  </url>",
  ].join("\n");
}

router.get("/sitemap.xml", async (req, res): Promise<void> => {
  const host = process.env["REPLIT_DOMAINS"]?.split(",")[0]
    ? `https://${process.env["REPLIT_DOMAINS"].split(",")[0]}`
    : `${req.protocol}://${req.get("host")}`;

  const today = new Date().toISOString().split("T")[0];

  const categories = await db
    .select({ slug: examCategoriesTable.slug, createdAt: examCategoriesTable.createdAt })
    .from(examCategoriesTable)
    .where(sql`${examCategoriesTable.parentSlug} IS NULL AND ${examCategoriesTable.isDraft} = false`);

  const entries: SitemapEntry[] = [
    // Static routes
    ...STATIC_ROUTES.map(r => ({
      url: `${host}${r.path}`,
      lastmod: today,
      changefreq: r.changefreq,
      priority: r.priority,
    })),

    // Exam category detail pages
    ...categories.map(c => ({
      url: `${host}/exams/${c.slug}`,
      lastmod: c.createdAt ? new Date(c.createdAt).toISOString().split("T")[0] : today,
      changefreq: "weekly",
      priority: "0.9",
    })),

    // Category landing pages
    ...categories.map(c => ({
      url: `${host}/category/${c.slug}`,
      lastmod: c.createdAt ? new Date(c.createdAt).toISOString().split("T")[0] : today,
      changefreq: "weekly",
      priority: "0.8",
    })),
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...entries.map(buildUrlTag),
    "</urlset>",
  ].join("\n");

  res.setHeader("Content-Type", "application/xml");
  res.setHeader("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  res.send(xml);
});

router.get("/robots.txt", (_req, res): void => {
  const domains = process.env["REPLIT_DOMAINS"]?.split(",")[0];
  const sitemapUrl = domains
    ? `https://${domains}/sitemap.xml`
    : "https://examai.in/sitemap.xml";

  const content = [
    "User-agent: *",
    "Allow: /",
    "",
    "# Private / authenticated pages",
    "Disallow: /admin",
    "Disallow: /dashboard",
    "Disallow: /profile",
    "Disallow: /exam/",
    "Disallow: /results/",
    "Disallow: /practice/",
    "Disallow: /subscription",
    "",
    "# Crawl delay for polite bots",
    "Crawl-delay: 1",
    "",
    `Sitemap: ${sitemapUrl}`,
  ].join("\n");

  res.setHeader("Content-Type", "text/plain");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.send(content);
});

export default router;
