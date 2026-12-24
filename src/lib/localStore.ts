/**
 * Dados da Web Loja que NÃO EXISTEM NO BACKEND.
 *
 * Ficam salvos só no navegador (localStorage), separados por loja.
 * Retorno do backend (14/12/2026): função do funcionário e responsável da
 * loja NÃO vão ser adicionados à API (só existem login da loja e login do
 * funcionário, sem subtipos; a loja não guarda dados de pessoa).
 * - Função do funcionário (Gerente / Trocador)
 * - Responsável da loja (Perfil da loja)
 * - Nome de quem está logado (menu "Logado como ...")
 */

export type EmployeeRole = "Gerente" | "Trocador";

const companyKey = (suffix: string) =>
  `offline:${localStorage.getItem("companyId") ?? "sem-loja"}:${suffix}`;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ---------------- Função do funcionário ----------------
// Guardada pelo e-mail (o cadastro na API não devolve o id criado).

export const employeeRoles = {
  get(email?: string | null): EmployeeRole | undefined {
    if (!email) return undefined;
    return read<Record<string, EmployeeRole>>(companyKey("roles"), {})[
      email.trim().toLowerCase()
    ];
  },
  set(email: string, role: EmployeeRole) {
    const all = read<Record<string, EmployeeRole>>(companyKey("roles"), {});
    all[email.trim().toLowerCase()] = role;
    write(companyKey("roles"), all);
  },
  rename(oldEmail: string, newEmail: string) {
    const all = read<Record<string, EmployeeRole>>(companyKey("roles"), {});
    const role = all[oldEmail.trim().toLowerCase()];
    if (!role) return;
    delete all[oldEmail.trim().toLowerCase()];
    all[newEmail.trim().toLowerCase()] = role;
    write(companyKey("roles"), all);
  },
};

// ---------------- Responsável da loja ----------------

export const storeResponsible = {
  get: () => read<string>(companyKey("responsible"), ""),
  set: (name: string) => write(companyKey("responsible"), name),
};

// ---------------- Usuário logado ----------------

const LOGGED_USER_KEY = "loggedUserName";

export const loggedUser = {
  get: () => localStorage.getItem(LOGGED_USER_KEY) ?? "",
  set: (name: string) => localStorage.setItem(LOGGED_USER_KEY, name),
  clear: () => localStorage.removeItem(LOGGED_USER_KEY),
};
