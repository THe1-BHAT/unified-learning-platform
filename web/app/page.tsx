import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LotusWelcome from "./lotus-welcome";
import { currentUser } from "../lib/auth";
import "./login/login.css";
import "./intro.css";

export const metadata: Metadata = {
  title: "Learn, practice, grow | NxGenVarsity × Prerana",
  description: "Explore technology, build practical skills, and find your next step with NxGenVarsity × Prerana.",
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (await currentUser()) redirect("/platforms");
  return <LotusWelcome />;
}
