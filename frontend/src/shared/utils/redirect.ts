/** Only same-site paths, so a crafted link cannot send a user elsewhere after login. */
export function safeRedirect(value: unknown): string {
  return typeof value === 'string' && /^\/(?![/\\])/.test(value) ? value : '/';
}
