/**
 * Banco fictício da versão MOCK TEST, salvo no navegador (localStorage).
 *
 * As alterações feitas nas telas (cadastros, edições, baixas…) ficam salvas
 * neste navegador. O banco é recriado ao clicar em "Restaurar dados" no selo
 * MOCK TEST ou automaticamente após alguns dias, para as datas continuarem
 * atuais (etiquetas das últimas 24h, cobranças do mês etc.).
 */
import { createRandom, DB_VERSION, generateDb, type MockDb } from "./seed";

const STORAGE_KEY = "etiqueta-mock-db";
const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;

let cache: MockDb | null = null;

function load(): MockDb | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const db = JSON.parse(raw) as MockDb;
    const age = Date.now() - new Date(db.seededAt).getTime();
    if (db.version !== DB_VERSION || !(age < MAX_AGE_MS)) return null;
    return db;
  } catch {
    return null;
  }
}

export function getDb(): MockDb {
  if (!cache) {
    cache = load() ?? generateDb();
    saveDb();
  }
  return cache;
}

export function saveDb() {
  if (!cache) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Sem espaço no navegador: os dados continuam valendo até recarregar.
  }
}

/** Recria o banco do zero e limpa os dados "offline" e a sessão. */
export function resetDb() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith("offline:"))
    .forEach((key) => localStorage.removeItem(key));
  localStorage.removeItem(STORAGE_KEY);
  cache = generateDb();
  saveDb();
}

/** Aleatoriedade para registros criados durante o uso. */
export const runtimeRandom = createRandom(
  (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0,
);
