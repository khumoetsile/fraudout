import fs from 'fs';
import path from 'path';

export type AppConfig = {
  envName: string;
  server: {
    port: number;
    origin: string;
    jwtSecret: string;
    uploadsDir: string;
  };
  db: {
    client: 'mysql2';
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
  };
  frontend: {
    apiBaseUrl: string;
    wsUrl: string;
  };
};

// __dirname is server/src, project root is two levels up
const root = path.resolve(__dirname, '../..');
const configPath = path.join(root, 'app-config.json');

if (!fs.existsSync(configPath)) {
  throw new Error(`Missing app-config.json at ${configPath}`);
}

const raw = fs.readFileSync(configPath, 'utf8');
const parsed: AppConfig = JSON.parse(raw);

// minimal validation
['server', 'db', 'frontend'].forEach((k) => {
  if (!(k in parsed)) throw new Error(`Invalid config: missing ${k}`);
});

// ensure uploads dir
const uploadsAbs = path.resolve(root, parsed.server.uploadsDir);
if (!fs.existsSync(uploadsAbs)) {
  fs.mkdirSync(uploadsAbs, { recursive: true });
}

export const config: AppConfig = parsed;
export const uploadsDirAbs = uploadsAbs;

