import { execSync } from 'node:child_process';
import type { TestProject } from 'vitest/node';

export default function setup({ config }: TestProject) {
  execSync('npx prisma migrate deploy', {
    stdio: 'pipe',
    env: { ...process.env, DATABASE_URL: config.env.DATABASE_URL },
  });
}
