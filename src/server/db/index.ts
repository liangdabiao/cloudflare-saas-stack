import { drizzle } from "drizzle-orm/d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import * as schema from "./schema";

// Resolve the D1 binding lazily (inside request handling):
// - deployed worker: bindings live on process.env (OpenNext injects them)
// - `next dev`: bindings come from the OpenNext dev proxy
export function getDb() {
  const env = getCloudflareContext().env;
  return drizzle(env.DATABASE, { schema, logger: true });
}
