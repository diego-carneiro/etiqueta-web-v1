/**
 * Banco fictício da versão MOCK TEST, salvo no navegador (localStorage).
 *
 * As alterações feitas nas telas (cadastros, edições, baixas…) ficam salvas
 * neste navegador. O banco é recriado ao clicar em "Restaurar dados" no selo
 * MOCK TEST ou automaticamente a cada novo dia, para as datas continuarem
 * atuais (etiquetas de hoje, buscas recentes, faturas do mês etc.).
 */
import { authStorage } from "@/api/authStorage";
import { createRandom, DB_VERSION, generateDb, type MockDb } from "./seed";

const STORAGE_KEY = "etiqueta-mock-db";

const sameDay = (iso: string) =>
  new Date(iso).toDateString() === new Date().toDateString();

function clearOfflineData() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith("offline:"))
    .forEach((key) => localStorage.removeItem(key));
}

let cache: MockDb | null = null;

function load(): MockDb | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const db = JSON.parse(raw) as MockDb;
    if (db.version === DB_VERSION && sameDay(db.seededAt)) return db;
    // Banco de outro dia (ou de outra versão): recria tudo e pede novo login,
    // para os dados guardados no navegador baterem com o banco novo.
    clearOfflineData();
    authStorage.clear();
    return null;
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
  clearOfflineData();
  localStorage.removeItem(STORAGE_KEY);
  cache = generateDb();
  saveDb();
}

/** Aleatoriedade para registros criados durante o uso. */
export const runtimeRandom = createRandom(
  (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0,
);
