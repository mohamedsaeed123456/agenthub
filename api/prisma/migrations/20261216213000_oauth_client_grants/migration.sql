-- Per-user OAuth grants so Disconnect hard-blocks the client until Allow again
CREATE TABLE "oauth_client_grants" (
    "user_id" UUID NOT NULL,
    "client_id" TEXT NOT NULL,
    "scopes" TEXT[],
    "approved_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(3),
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "oauth_client_grants_pkey" PRIMARY KEY ("user_id","client_id")
);

CREATE INDEX "oauth_client_grants_client_id_idx" ON "oauth_client_grants"("client_id");

ALTER TABLE "oauth_client_grants" ADD CONSTRAINT "oauth_client_grants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
