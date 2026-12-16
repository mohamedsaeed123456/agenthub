-- Backfill active grants from live refresh tokens (pre-grant era connections)
INSERT INTO "oauth_client_grants" ("user_id", "client_id", "scopes", "approved_at", "revoked_at", "updated_at")
SELECT DISTINCT ON (r."user_id", r."client_id")
  r."user_id",
  r."client_id",
  r."scopes",
  r."created_at",
  NULL,
  CURRENT_TIMESTAMP
FROM "oauth_refresh_tokens" r
WHERE r."revoked_at" IS NULL
  AND r."expires_at" > CURRENT_TIMESTAMP
ORDER BY r."user_id", r."client_id", r."created_at" DESC
ON CONFLICT ("user_id", "client_id") DO NOTHING;
