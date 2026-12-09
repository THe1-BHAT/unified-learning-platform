import "server-only";

import { prisma } from "./prisma";

export type Platform = {
  id: string;
  name: string;
  description: string;
  href: string;
};

const defaultPlatforms: Platform[] = [
  {
    id: "learning-studio",
    name: "Learning Studio",
    description: "Cybersecurity and Data Engineering & MLOps courses, labs, and resources.",
    href: "/studio/",
  },
];

/**
 * Active database records are the runtime catalog. The environment variable
 * remains a bootstrap fallback. Keep hrefs as local paths so each platform
 * uses this app's first-party session and access controls.
 */
function normalizePlatform(item: unknown): Platform | null {
  if (!item || typeof item !== "object") return null;
  const candidate = item as Record<string, unknown>;
  if (typeof candidate.id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(candidate.id)
    || typeof candidate.name !== "string" || typeof candidate.description !== "string"
    || typeof candidate.href !== "string" || !candidate.href.startsWith("/")
    || candidate.href.startsWith("//") || candidate.href.includes("\\")
    || candidate.href.includes("?") || candidate.href.includes("#")) return null;
  return { id: candidate.id, name: candidate.name, description: candidate.description, href: candidate.href };
}

export async function getPlatforms(): Promise<Platform[]> {
  const raw = process.env.NEXT_PUBLIC_PLATFORM_REGISTRY;
  let environmentPlatforms: Platform[] = [];

  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) environmentPlatforms = parsed.map(normalizePlatform).filter((item): item is Platform => item !== null);
    } catch {
      // Invalid deployment configuration falls through to the database/default catalog.
    }
  }

  try {
    const data = await prisma.platformRegistry.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, description: true, href: true } });
    const databasePlatforms = data.map(normalizePlatform).filter((item): item is Platform => item !== null);
    if (databasePlatforms.length) return databasePlatforms;
  } catch { /* The database may be unavailable during a static preview. */ }
  return environmentPlatforms.length ? environmentPlatforms : defaultPlatforms;
}

