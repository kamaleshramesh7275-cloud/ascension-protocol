import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@shared/schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.warn("DATABASE_URL is not set, utilizing in-memory storage.");
}

const isNeonUrl = Boolean(databaseUrl && databaseUrl.includes("neon.tech"));

export const db = !databaseUrl
  ? null
  : isNeonUrl
    ? drizzleNeon(neon(databaseUrl), { schema })
    : drizzlePg(
        postgres(databaseUrl, {
          prepare: false, // Required for Supabase Transaction Pooler (:6543) on serverless
          ssl: "require",
          max: process.env.VERCEL ? 1 : 10,
          connect_timeout: 5,
          idle_timeout: 20,
        }),
        { schema }
      );
