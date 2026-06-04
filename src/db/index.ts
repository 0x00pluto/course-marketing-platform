import { createClient } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

export type Db = LibSQLDatabase<typeof schema>;

function createLibsqlClient() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    throw new Error("TURSO_DATABASE_URL is required");
  }

  const isLocalFile = url.startsWith("file:");
  return createClient({
    url,
    authToken: isLocalFile ? undefined : process.env.TURSO_AUTH_TOKEN,
  });
}

export const db: Db = drizzle(createLibsqlClient(), { schema });
