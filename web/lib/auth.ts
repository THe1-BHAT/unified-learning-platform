import "server-only";

import { prisma } from "./prisma";
import { createClient } from "./supabase/server";

export async function currentUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;

  return prisma.profile.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, fullName: true, emailVerifiedAt: true },
  });
}
