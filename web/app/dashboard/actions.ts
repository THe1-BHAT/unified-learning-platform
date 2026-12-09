"use server";

import { revalidatePath } from "next/cache";
import { currentUser } from "../../lib/auth";
import { prisma } from "../../lib/prisma";

export async function setLeaderboardVisibility(formData: FormData) {
  const visible = formData.get("visible") === "true";
  const user = await currentUser();
  if (!user) return;
  await prisma.profile.update({ where: { id: user.id }, data: { showOnLeaderboard: visible } });
  revalidatePath("/dashboard");
}
