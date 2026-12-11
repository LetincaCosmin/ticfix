import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
export default defineConfig([...nextVitals, ...nextTs, {
  files: ['src/components/**/*.{ts,tsx}', 'src/app/**/*.{ts,tsx}'],
  rules: { 'no-restricted-imports': ['error', { paths: ['@prisma/client', '@prisma/adapter-better-sqlite3', '@/server/db', '@/server/database'], patterns: ['**/server/db', '**/server/database'] }] },
}, globalIgnores(['generated/**', '.backups/**', '.next/**', '.npm-cache/**', '.test-data/**', 'next-env.d.ts'])]);
