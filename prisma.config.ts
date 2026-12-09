import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Use Supabase's direct connection for schema changes when available.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});
