/// <reference types="vite/client" />
/** Build-time settings read by src/data-access/select.ts. Unset VITE_API_URL runs the demo adapter. */
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
