import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  SessionParams,
  UpdateProfileInput,
} from '../../contracts/index.js';
import type { Request, Response } from 'express';
import { getAuth } from '../../shared/auth-context.js';
import { AppError, UnauthorizedError } from '../../shared/errors.js';
import { CSRF_COOKIE, CSRF_HEADER, REFRESH_COOKIE } from './auth.constants.js';
import type { AuthService, ClientInfo } from './auth.service.js';
import type { AuthCookies } from './cookies.js';

const clientInfo = (req: Request): ClientInfo => ({
  userAgent: req.get('user-agent')?.slice(0, 500) ?? null,
  ip: req.ip ?? null,
});

export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly cookies: AuthCookies,
    private readonly issueCsrfHeader?: (res: Response, sessionId: string) => void,
  ) {}

  register = async (req: Request, res: Response) => {
    const input = res.locals.body as RegisterInput;
    const { user, tokens } = await this.auth.register(input, clientInfo(req));
    this.cookies.set(res, tokens);
    res.status(201).json({ data: user });
  };

  login = async (req: Request, res: Response) => {
    const input = res.locals.body as LoginInput;
    const { user, tokens } = await this.auth.login(input, clientInfo(req));
    this.cookies.set(res, tokens);
    res.json({ data: user });
  };

  refresh = async (req: Request, res: Response) => {
    const token: unknown = req.cookies[REFRESH_COOKIE];
    if (typeof token !== 'string') throw new UnauthorizedError();

    try {
      const { user, tokens } = await this.auth.refresh(token, {
        header: req.get(CSRF_HEADER),
        cookie: req.cookies[CSRF_COOKIE],
      });
      this.cookies.set(res, tokens);
      res.json({ data: user });
    } catch (error) {
      // Drop dead cookies. After a race the browser already holds newer ones, so keep those.
      if (error instanceof AppError && error.code === 'UNAUTHORIZED') this.cookies.clear(res);
      throw error;
    }
  };

  logout = async (_req: Request, res: Response) => {
    await this.auth.logout(getAuth(res));
    this.cookies.clear(res);
    res.status(204).end();
  };

  logoutAll = async (_req: Request, res: Response) => {
    await this.auth.logoutAll(getAuth(res));
    this.cookies.clear(res);
    res.status(204).end();
  };

  me = async (_req: Request, res: Response) => {
    const auth = getAuth(res);
    this.issueCsrfHeader?.(res, auth.sessionId);
    res.json({ data: await this.auth.getProfile(auth) });
  };

  updateMe = async (_req: Request, res: Response) => {
    const input = res.locals.body as UpdateProfileInput;
    res.json({ data: await this.auth.updateProfile(getAuth(res), input) });
  };

  changePassword = async (_req: Request, res: Response) => {
    await this.auth.changePassword(getAuth(res), res.locals.body as ChangePasswordInput);
    res.status(204).end();
  };

  listSessions = async (_req: Request, res: Response) => {
    res.json({ data: await this.auth.listSessions(getAuth(res)) });
  };

  revokeSession = async (_req: Request, res: Response) => {
    const auth = getAuth(res);
    const { sessionId } = res.locals.params as SessionParams;
    await this.auth.revokeSession(auth, sessionId);
    if (sessionId === auth.sessionId) this.cookies.clear(res);
    res.status(204).end();
  };
}
