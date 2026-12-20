import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let loaded = false;

export function loadEnv() {
  if (loaded) {
    return;
  }
  loaded = true;

  if (process.env.NODE_ENV === 'test') {
    return;
  }

  // Load project root .env first, then allow server/.env for any unset keys
  dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}

// Execute immediately on module import so ESM hoisting never reads process.env before dotenv runs
loadEnv();
