import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LotusWelcome from "./lotus-welcome";
import { createSupabaseServerClient } from "../lib/supabase/server";
import "./login/login.css";
import "./intro.css";

export const metadata: Metadata = {
  title: "Learn, practice, grow | NxGenVarsity × Prerana",
  description: "Explore technology, build practical skills, and find your next step with NxGenVarsity × Prerana.",
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) redirect("/studio/");
  }
  return <LotusWelcome />;
}
