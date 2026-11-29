import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

const candidateEnvPaths = Array.from(
  new Set([
    path.resolve(__dirname, '../.env'),
    path.resolve(__dirname, '../../.env'),
    path.resolve(__dirname, '../../../.env'),
    path.resolve(process.cwd(), 'server', '.env'),
    path.resolve(process.cwd(), '.env'),
  ])
);

const loadedEnvFiles: string[] = [];

for (const envPath of candidateEnvPaths) {
  if (fs.existsSync(envPath)) {
    // Allow .env to populate keys that are unset or blank, without overwriting real host env vars
    if (process.env.DATABASE_URL !== undefined && process.env.DATABASE_URL.trim() === '') {
      delete process.env.DATABASE_URL;
    }
    dotenv.config({ path: envPath, override: false, quiet: true });
    loadedEnvFiles.push(envPath);
  }
}

export interface EnvValidationResult {
  databaseConfigured: boolean;
  isMongoUrl: boolean;
  jwtSecretConfigured: boolean;
  loadedFilesCount: number;
}

export function validateEnvironment(): EnvValidationResult {
  const dbUrl = process.env.DATABASE_URL?.trim() || '';
  const databaseConfigured = dbUrl.length > 0;
  const isMongoUrl = /^mongodb(\+srv)?:\/\//i.test(dbUrl);
  const jwtSecretConfigured = Boolean(
    process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
  );

  if (loadedEnvFiles.length > 0) {
    const labels = loadedEnvFiles.map(
      (p) => `${path.basename(path.dirname(p))}/${path.basename(p)}`
    );
    console.log(`[env] Loaded .env file(s): ${labels.join(', ')}`);
  } else {
    console.log('[env] No .env file found on disk; using host/process environment variables.');
  }

  if (!databaseConfigured) {
    console.error(
      '[env] DATABASE_URL is NOT configured. Set DATABASE_URL in server/.env or environment variables.'
    );
  } else if (!isMongoUrl) {
    console.warn(
      '[env] DATABASE_URL is configured, but does not use mongodb:// or mongodb+srv:// scheme.'
    );
  } else {
    console.log('[env] DATABASE_URL is configured (MongoDB connection string detected).');
  }

  if (!jwtSecretConfigured) {
    console.warn('[env] JWT_SECRET is not set; using development fallback secret.');
  } else {
    console.log('[env] JWT_SECRET is configured.');
  }

  return {
    databaseConfigured,
    isMongoUrl,
    jwtSecretConfigured,
    loadedFilesCount: loadedEnvFiles.length,
  };
}
