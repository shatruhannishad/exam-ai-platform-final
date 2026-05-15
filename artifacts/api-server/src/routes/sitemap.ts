import { Router, type IRouter } from "express";
import { db, examCategoriesTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

const STATIC_ROUTES = [
  "/",
  "/exams",
  "/mock-tests",
  "/notes",
  "/leaderboard",
  "/pricing",
  "/login",
  "/register",
];

router.get("/sitemap.xml", async (req, res): Promise<void> => {
  const host = process.env["REPLIT_DOMAINS"]?.split(",")[0]
    ? `https://${process.env["REPLIT_DOMAINS"].split(",")[0]}`
    : `${req.protocol}://${req.get("host")}`;

  const categories = await db
    .select({ slug: examCategoriesTable.slug })
    .from(examCategoriesTable)
    .where(sql`${examCategoriesTable.parentSlug} IS NULL AND ${examCategoriesTable.isDraft} = false`);

  const urls: string[] = [
    ...STATIC_ROUTES.map((r) => `${host}${r}`),
    ...categories.map((c) => `${host}/exams/${c.slug}`),
    ...categories.map((c) => `${host}/category/${c.slug}`),
  ];

  const urlset = urls
    .map(
      (u) => `  <url>\n    <loc>${u}</loc>\n    <changefreq>weekly</changefreq>\n  </url>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlset}\n</urlset>`;

  res.setHeader("Content-Type", "application/xml");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.send(xml);
});

router.get("/robots.txt", (_req, res): void => {
  const domains = process.env["REPLIT_DOMAINS"]?.split(",")[0];
  const sitemapUrl = domains
    ? `https://${domains}/sitemap.xml`
    : "https://examai.in/sitemap.xml";

  res.setHeader("Content-Type", "text/plain");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /dashboard\nDisallow: /profile\nDisallow: /exam/\nDisallow: /results/\n\nSitemap: ${sitemapUrl}\n`);
});

export default router;
