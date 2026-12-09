import "server-only";

import { prisma } from "./prisma";
import { createClient } from "./supabase/server";

export async function currentUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;

  const fullName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null;
  const emailVerifiedAt = user.email_confirmed_at ? new Date(user.email_confirmed_at) : null;

  const existingProfile = await prisma.profile.findUnique({ where: { id: user.id } });
  if (!existingProfile && user.email && emailVerifiedAt) {
    const legacyProfile = await prisma.profile.findUnique({ where: { email: user.email } });
    if (legacyProfile) {
      return prisma.profile.update({
        where: { id: legacyProfile.id },
        data: {
          id: user.id,
          passwordHash: null,
          ...(fullName ? { fullName } : {}),
          emailVerifiedAt,
        },
        select: { id: true, email: true, fullName: true, emailVerifiedAt: true, role: true },
      });
    }
  }

  // The auth trigger is the normal profile creation path. Upsert here as a
  // fallback so a verified Supabase user can still enter if the trigger has
  // not been installed yet.
  return prisma.profile.upsert({
    where: { id: user.id },
    create: {
      id: user.id,
      email: user.email,
      fullName,
      emailVerifiedAt,
      wallet: { create: { balance: 50 } },
      coinTransactions: {
        create: {
          rewardType: "signup",
          amount: 50,
          referenceId: user.id,
          idempotencyKey: "signup",
          balanceAfter: 50,
        },
      },
    },
    update: {
      email: user.email,
      ...(fullName ? { fullName } : {}),
      ...(emailVerifiedAt ? { emailVerifiedAt } : {}),
    },
    select: { id: true, email: true, fullName: true, emailVerifiedAt: true, role: true },
  });
}
