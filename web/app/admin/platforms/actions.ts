"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { normalizePlatformHref } from "../../../lib/platforms";

function slugify(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
}

export async function addPlatformLink(formData: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login?next=%2Fadmin%2Fplatforms");
  if (user.role !== "admin") redirect("/platforms");

  const name = String(formData.get("name") ?? "").trim();
  const rawHref = String(formData.get("href") ?? "").trim();
  const destination = normalizePlatformHref(rawHref);
  if (name.length < 2 || name.length > 80 || !destination) {
    redirect("/admin/platforms?error=invalid");
  }

  const id = slugify(name);
  if (!id) redirect("/admin/platforms?error=invalid");

  const existing = await prisma.platformRegistry.findUnique({ where: { id }, select: { id: true, sortOrder: true } });
  const maximum = await prisma.platformRegistry.aggregate({ _max: { sortOrder: true } });
  const sortOrder = existing?.sortOrder ?? (maximum._max.sortOrder ?? 0) + 10;

  try {
    await prisma.platformRegistry.upsert({
      where: { id },
      create: {
        id,
        name,
        description: `Visit ${name}.`,
        href: destination.href,
        active: true,
        sortOrder,
      },
      update: {
        name,
        description: `Visit ${name}.`,
        href: destination.href,
        active: true,
        updatedAt: new Date(),
      },
    });
  } catch {
    redirect("/admin/platforms?error=save");
  }

  revalidatePath("/platforms");
  revalidatePath("/admin/platforms");
  redirect("/admin/platforms?added=1");
}

export async function removePlatformLink(formData: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login?next=%2Fadmin%2Fplatforms");
  if (user.role !== "admin") redirect("/platforms");

  const id = String(formData.get("id") ?? "").trim();
  if (!id || id === "learning-studio") redirect("/admin/platforms?error=delete");

  let removed = false;
  try {
    const result = await prisma.platformRegistry.updateMany({
      where: { id, active: true },
      data: { active: false, updatedAt: new Date() },
    });
    removed = result.count > 0;
  } catch {
    removed = false;
  }
  if (!removed) redirect("/admin/platforms?error=delete");

  revalidatePath("/platforms");
  revalidatePath("/admin/platforms");
  redirect("/admin/platforms?removed=1");
}
