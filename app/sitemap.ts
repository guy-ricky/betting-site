import type { MetadataRoute } from "next";
import { site } from "../lib/seo";
import { getAllPosts } from "@/lib/posts";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const base = site.url;
    const staticRoutes = [
        "/", "/about", "/pricing", "/how-it-works", "/faq",
        "/affiliate", "/predictions", "/blog",
    ];

    const posts = await getAllPosts();
    return [
        ...staticRoutes.map(p => ({ url: `${base}${p}`, priority: p === "/" ? 1 : 0.6 })),
        ...posts.map(p => ({ url: `${base}/blog/${p.slug}`, lastModified: p.date })),
    ];
}
