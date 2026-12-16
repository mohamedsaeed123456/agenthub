import { emailSchema, passwordSchema } from '../src/contracts/index.js';
import { z } from 'zod';
import { createDb } from '../src/db/client.js';
import { hashPassword } from '../src/shared/password.js';

const env = z
  .object({
    DATABASE_URL: z.url(),
    SEED_ADMIN_EMAIL: emailSchema,
    SEED_ADMIN_PASSWORD: passwordSchema,
  })
  .parse(process.env);

const db = createDb(env.DATABASE_URL);

// Never overwrites an existing account.
await db.user.upsert({
  where: { email: env.SEED_ADMIN_EMAIL },
  update: {},
  create: {
    email: env.SEED_ADMIN_EMAIL,
    passwordHash: await hashPassword(env.SEED_ADMIN_PASSWORD),
    firstName: 'Super',
    lastName: 'Admin',
    platformRole: 'SUPER_ADMIN',
  },
});

await db.$disconnect();
process.stdout.write(`Super admin ready: ${env.SEED_ADMIN_EMAIL}\n`);
