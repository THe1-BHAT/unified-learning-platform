import type { Metadata } from "next";
import AuthExperience from "./auth-experience";
import { getPlatforms } from "../../lib/platforms";

export const metadata: Metadata = {
  title: "Sign in | NxGenVarsity × Prerana",
  description: "Sign in or create your NxGenVarsity × Prerana learning account.",
};

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const platforms = await getPlatforms();
  return <AuthExperience platforms={platforms} />;
}
