/**
 * Endereço da API por ambiente.
 *
 * - Produção (https://api.etiquetadigital.app): sem Swagger. Usada pelo site
 *   de produção, etiquetadigital.app (branch `main`).
 * - Homologação/staging (https://api-staging.etiquetadigital.app): cópia da
 *   produção com dados simulados e Swagger em /swagger/index.html. Usada nos
 *   previews da Vercel (API-test) e no localhost.
 *
 * `VITE_API_URL` no ambiente do build sobrescreve a escolha.
 */
export const PRODUCTION_API_URL = "https://api.etiquetadigital.app";
export const STAGING_API_URL = "https://api-staging.etiquetadigital.app";

const PRODUCTION_HOSTS = new Set(["etiquetadigital.app", "www.etiquetadigital.app"]);

const fromEnv = (import.meta.env.VITE_API_URL as string | undefined)?.trim();

export const API_URL = (
  fromEnv ||
  (typeof window !== "undefined" && PRODUCTION_HOSTS.has(window.location.hostname)
    ? PRODUCTION_API_URL
    : STAGING_API_URL)
).replace(/\/+$/, "");
