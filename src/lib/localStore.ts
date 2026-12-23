/**
 * Dados da Web Loja que NÃO EXISTEM NO BACKEND.
 *
 * Ficam salvos só no navegador (localStorage), separados por loja.
 * Retorno do backend (14/12/2026): função do funcionário e responsável da
 * loja NÃO vão ser adicionados à API (só existem login da loja e login do
 * funcionário, sem subtipos; a loja não guarda dados de pessoa).
 * - Função do funcionário (Gerente / Trocador)
 * - Funcionários desativados (se a API passar a devolver inativos, sai daqui)
 * - Responsável da loja (Perfil da loja)
 * - Nome de quem está logado (menu "Logado como ...")
 * - Buscas recentes de placa (tela Buscar placa)
 */

export type EmployeeRole = "Gerente" | "Trocador";

export type DeactivatedEmployee = {
  id: string;
  name: string;
  email: string;
  role?: EmployeeRole;
  deactivatedAt: string;
};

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

// ---------------- Funcionários desativados ----------------

export const deactivatedEmployees = {
  list(): DeactivatedEmployee[] {
    return read<DeactivatedEmployee[]>(companyKey("deactivated"), []);
  },
  add(employee: Omit<DeactivatedEmployee, "deactivatedAt">) {
    const all = deactivatedEmployees
      .list()
      .filter((e) => e.id !== employee.id);
    all.push({ ...employee, deactivatedAt: new Date().toISOString() });
    write(companyKey("deactivated"), all);
  },
  update(id: string, patch: Partial<DeactivatedEmployee>) {
    write(
      companyKey("deactivated"),
      deactivatedEmployees
        .list()
        .map((e) => (e.id === id ? { ...e, ...patch } : e)),
    );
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
