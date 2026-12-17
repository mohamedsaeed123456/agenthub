import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import { ACCESS_TTL_SECONDS } from './auth.constants.js';

const ISSUER = 'team-tasks';
const AUDIENCE = 'team-tasks-web';

export class TokenService {
  private readonly jwtKey: Uint8Array;

  constructor(
    jwtSecret: string,
    private readonly csrfSecret: string,
  ) {
    this.jwtKey = new TextEncoder().encode(jwtSecret);
  }

  signAccessToken(userId: string, sessionId: string) {
    return new SignJWT({ sid: sessionId })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(userId)
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
      .sign(this.jwtKey);
  }

  async verifyAccessToken(token: string) {
    try {
      const { payload } = await jwtVerify(token, this.jwtKey, {
        algorithms: ['HS256'],
        issuer: ISSUER,
        audience: AUDIENCE,
      });
      if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') return null;
      return { userId: payload.sub, sessionId: payload.sid };
    } catch {
      return null;
    }
  }

  createRefreshToken() {
    const token = randomBytes(32).toString('base64url');
    return { token, hash: this.hashRefreshToken(token) };
  }

  hashRefreshToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  csrfToken(sessionId: string) {
    return createHmac('sha256', this.csrfSecret).update(sessionId).digest('base64url');
  }

  /**
   * Header must match the session CSRF. Cookie is optional double-submit when
   * present (same-site). Cross-origin SPAs send the header from memory because
   * they cannot read the API-host cookie via document.cookie.
   */
  isValidCsrf(sessionId: string, header: string | undefined, cookie: string | undefined) {
    if (!header) return false;
    const expected = Buffer.from(this.csrfToken(sessionId));
    const actual = Buffer.from(header);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;
    if (cookie != null && cookie !== '' && cookie !== header) return false;
    return true;
  }
}
