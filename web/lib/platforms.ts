import "server-only";

import { prisma } from "./prisma";

export type Platform = {
  id: string;
  name: string;
  description: string;
  href: string;
  external: boolean;
};

const defaultPlatforms: Platform[] = [
  {
    id: "learning-studio",
    name: "Learning Studio",
    description: "Cybersecurity and Data Engineering & MLOps courses, labs, and resources.",
    href: "/studio/",
    external: false,
  },
];

export function normalizePlatformHref(value: string): { href: string; external: boolean } | null {
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) {
    return { href: value, external: false };
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return { href: url.toString(), external: true };
  } catch {
    return null;
  }
}

/**
 * Active database records are the runtime catalog. The environment variable
 * remains a bootstrap fallback. Destinations can be same-origin paths or
 * HTTPS websites; external sites use their own authentication.
 */
function normalizePlatform(item: unknown): Platform | null {
  if (!item || typeof item !== "object") return null;
  const candidate = item as Record<string, unknown>;
  if (typeof candidate.id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(candidate.id)
    || typeof candidate.name !== "string" || typeof candidate.description !== "string"
    || typeof candidate.href !== "string") return null;
  const destination = normalizePlatformHref(candidate.href);
  if (!destination) return null;
  return { id: candidate.id, name: candidate.name, description: candidate.description, ...destination };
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

