import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

const envCandidates = Array.from(
  new Set([
    path.resolve(__dirname, ".env"),
    path.resolve(__dirname, "..", ".env"),
    path.resolve(process.cwd(), "server", ".env"),
    path.resolve(process.cwd(), ".env"),
  ])
);

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    if (process.env.DATABASE_URL !== undefined && process.env.DATABASE_URL.trim() === "") {
      delete process.env.DATABASE_URL;
    }
    dotenv.config({ path: envPath, override: false, quiet: true });
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "ts-node prisma/seed.ts",
  },
});
