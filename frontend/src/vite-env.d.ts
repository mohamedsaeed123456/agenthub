/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public API origin in production. Empty locally (Vite proxy). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
