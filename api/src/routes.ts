import { Router } from 'express';
import type { Env } from './config/env.js';
import type { Db } from './db/client.js';
import { createAuthModule, type AuthService } from './modules/auth/index.js';
import { createCompaniesModule, type CompaniesService } from './modules/companies/index.js';
import { createOAuthModule, type MeridianOAuthProvider, type OAuthModule } from './modules/oauth/index.js';
import { createTasksModule, type TasksService } from './modules/tasks/index.js';
import { createUsersModule, UsersRepository } from './modules/users/index.js';

export interface ApiModules {
  router: Router;
  authService: AuthService;
  tasksService: TasksService;
  companiesService: CompaniesService;
  usersService: ReturnType<typeof createUsersModule>['service'];
  oauth: OAuthModule;
  oauthProvider: MeridianOAuthProvider;
}

export function apiRouter(db: Db, env: Env): ApiModules {
  const router = Router();
  const auth = createAuthModule(db, env);
  const usersRepo = new UsersRepository();
  const users = createUsersModule(db, auth.protect);
  const companies = createCompaniesModule(db, auth.protect, usersRepo);
  const tasks = createTasksModule(
    db,
    auth.protect,
    companies.service,
    companies.repository,
    usersRepo,
  );
  const oauth = createOAuthModule(db, env, auth.service, auth.protect);

  router.get('/health', async (_req, res) => {
    await db.$queryRaw`SELECT 1`;
    res.json({ data: { status: 'ok' } });
  });

  router.use('/auth', auth.router);
  router.use('/users', users.router);
  router.use('/companies', companies.router);
  router.use('/tasks', tasks.router);
  router.use('/oauth', oauth.appRouter);

  return {
    router,
    authService: auth.service,
    tasksService: tasks.service,
    companiesService: companies.service,
    usersService: users.service,
    oauth,
    oauthProvider: oauth.provider,
  };
}
