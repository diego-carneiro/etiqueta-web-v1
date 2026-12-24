/**
 * Rotas da API simulada. Cada handler espelha o contrato usado pelos
 * services em src/api/services (mesmos caminhos, parâmetros e formatos).
 */
import type { CustomerVehicle } from "@/api/services/customerService";
import type { LabelItemInput, LabelsRecord } from "@/api/services/labelsService";
import type { Payment } from "@/api/services/paymentsService";
import { getDb, runtimeRandom as random, saveDb } from "./db";
import {
  ADMIN_EMAIL,
  COMPOSITIONS,
  MAIN_COMPANY_ID,
  NOT_FOUND_PLATE,
  PACKAGE_TYPES,
  VISCOSITIES,
  buildCustomerWithVehicle,
  buildItem,
  serviceInterval,
  type MockCompany,
  type MockEmployee,
} from "./seed";

// ---------------------------------------------------------------------------
// Infraestrutura
// ---------------------------------------------------------------------------

export type Session =
  | { kind: "admin" }
  | { kind: "company"; companyId: string }
  | null;

export type MockRequest = {
  method: string;
  path: string;
  params: Record<string, string>;
  query: Record<string, unknown>;
  headers: Record<string, string>;
  body: Record<string, unknown>;
  session: Session;
};

export type MockResponse = { status: number; data: unknown };

type Handler = (req: MockRequest) => MockResponse;

const ok = (data: unknown = null, status = 200): MockResponse => ({ status, data });
const noContent = (): MockResponse => ({ status: 204, data: null });
const fail = (status: number, title: string, detail?: string): MockResponse => ({
  status,
  data: { title, detail: detail ?? title, status },
});

const ADMIN_TOKEN = "mock.admin";
const companyToken = (id: string) => `mock.company.${id}`;

export function sessionFromToken(token: string | null): Session {
  if (!token) return null;
  if (token === ADMIN_TOKEN) return { kind: "admin" };
  if (token.startsWith("mock.company.")) {
    return { kind: "company", companyId: token.slice("mock.company.".length) };
  }
  return null;
}

const scopeCompanyId = (req: MockRequest) =>
  req.session?.kind === "company" ? req.session.companyId : undefined;

function paginate<T>(items: T[], req: MockRequest) {
  const page = Math.max(1, Number(req.headers.page) || 1);
  // Como a API real: no máximo 100 por página.
  const pageSize = Math.min(100, Math.max(1, Number(req.headers.pagesize) || 10));
  const totalCount = items.length;
  return {
    page,
    pageSize,
    totalCount,
    totalPages: Math.ceil(totalCount / pageSize),
    data: items.slice((page - 1) * pageSize, page * pageSize),
  };
}

const text = (value: unknown) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

const normalize = (value: string | null | undefined) =>
  (value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const contains = (value: string | null | undefined, query: unknown) =>
  normalize(value).includes(normalize(String(query ?? "").trim()));

const allVehicles = () => getDb().customers.flatMap((c) => c.vehicles);

const findCompany = (id: string) => getDb().companies.find((c) => c.id === id);

const companyLabels = (companyId?: string) =>
  getDb().labels.filter((l) => !companyId || l.companyId === companyId);

/** Dados da Web Loja guardados no navegador (ver src/lib/localStore.ts). */
function seedOfflineStore(company: MockCompany) {
  const rolesKey = `offline:${company.id}:roles`;
  if (!localStorage.getItem(rolesKey)) {
    const roles = Object.fromEntries(
      getDb()
        .employees.filter((e) => e.companyId === company.id)
        .map((e) => [e.email.toLowerCase(), e.roleName]),
    );
    localStorage.setItem(rolesKey, JSON.stringify(roles));
  }
  const responsibleKey = `offline:${company.id}:responsible`;
  if (!localStorage.getItem(responsibleKey)) {
    localStorage.setItem(responsibleKey, JSON.stringify(company.responsible));
  }

  // Buscas recentes de hoje: carros com etiqueta salva hoje + alguns sem etiqueta.
  const recentKey = `offline:${company.id}:recentSearches`;
  if (!localStorage.getItem(recentKey)) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const vehicles = allVehicles();
    const carName = (id: string) => {
      const v = vehicles.find((x) => x.id === id);
      return v ? `${v.brand} ${v.model} ${v.year}` : "";
    };
    const saved = companyLabels(company.id)
      .filter((l) => new Date(l.createdAt).getTime() >= startOfDay.getTime())
      .map((l) => ({
        plate: l.vehicleLicensePlate,
        vehicleId: l.vehicleId,
        car: carName(l.vehicleId),
        searchedAt: new Date(new Date(l.createdAt).getTime() - 8 * 60 * 1000).toISOString(),
        labelSaved: true,
      }))
      .filter((r) => new Date(r.searchedAt).getTime() >= startOfDay.getTime());
    const savedIds = new Set(saved.map((r) => r.vehicleId));
    const minutesToday = Math.floor((Date.now() - startOfDay.getTime()) / 60000);
    // Uma busca de carro com cliente pendente (selo "Cliente pendente").
    const pendingIds = new Set(
      getDb()
        .customers.filter((c) => c.approvalStatus !== 1)
        .flatMap((c) => c.vehicles.map((v) => v.id)),
    );
    const firstPending = vehicles.find((v) => pendingIds.has(v.id));
    const pending = [
      ...(firstPending ? [firstPending] : []),
      ...vehicles
        .filter((v) => !savedIds.has(v.id) && !pendingIds.has(v.id))
        .slice(3, 4),
    ]
      .map((v, i) => ({
        plate: v.licensePlate,
        vehicleId: v.id,
        car: `${v.brand} ${v.model} ${v.year}`,
        searchedAt: new Date(
          startOfDay.getTime() + Math.floor(minutesToday * (i === 0 ? 0.9 : 0.4)) * 60000,
        ).toISOString(),
        labelSaved: false,
        pending: pendingIds.has(v.id),
      }))
      .filter(() => minutesToday > 30);
    const all = [...saved, ...pending]
      .sort((a, b) => b.searchedAt.localeCompare(a.searchedAt))
      .slice(0, 10);
    localStorage.setItem(recentKey, JSON.stringify(all));
  }
}

// ---------------------------------------------------------------------------
// Autenticação
// ---------------------------------------------------------------------------

const loginCompany: Handler = (req) => {
  const email = text(req.body.email);
  if (!email || !req.body.password) {
    return fail(400, "Dados inválidos", "Informe e-mail e senha.");
  }
  const db = getDb();
  // Qualquer e-mail não cadastrado entra na loja principal.
  const company =
    db.companies.find((c) => c.email?.toLowerCase() === email) ??
    findCompany(MAIN_COMPANY_ID)!;

  if (company.approvalStatus === 2) {
    return fail(
      403,
      "Cadastro reprovado",
      "O cadastro desta loja não foi aprovado pela UnionX. Fale com o suporte.",
    );
  }

  if (company.approvalStatus === 0) {
    return ok({
      id: company.id,
      username: company.responsible,
      email: company.email,
      token: "",
      sessionTimeout: 3600,
      isActive: true,
      approvalStatus: 0,
      approvalStatusDescription: "WaitingApproval",
    });
  }

  seedOfflineStore(company);
  return ok({
    id: company.id,
    username: company.responsible,
    email: company.email,
    token: companyToken(company.id),
    sessionTimeout: 3600,
    isActive: true,
    approvalStatus: 1,
    approvalStatusDescription: "Approved",
  });
};

const loginAdmin: Handler = (req) => {
  if (!text(req.body.email) || !req.body.password) {
    return fail(400, "Dados inválidos", "Informe e-mail e senha.");
  }
  return ok({
    id: "a0000000-0000-4000-8000-000000000001",
    username: "Administrador UnionX",
    email: ADMIN_EMAIL,
    token: ADMIN_TOKEN,
    sessionTimeout: 3600,
    isActive: true,
    approvalStatus: 1,
    approvalStatusDescription: "Approved",
  });
};

const passwordRecovery: Handler = () => noContent();

const passwordRecoveryConfirm: Handler = (req) => {
  const code = String(req.body.code ?? "");
  if (code.length !== 6) {
    return fail(400, "Invalid or expired recovery code.");
  }
  if (String(req.body.newPassword ?? "").length < 6) {
    return fail(400, "A senha precisa ter pelo menos 6 caracteres.");
  }
  return noContent();
};

// ---------------------------------------------------------------------------
// Lojas
// ---------------------------------------------------------------------------

const listCompanies: Handler = (req) => {
  const companies = [...getDb().companies].sort((a, b) =>
    (a.tradeName ?? "").localeCompare(b.tradeName ?? ""),
  );
  return ok({
    ...paginate(
      companies.map((c) => ({
        id: c.id,
        legalName: c.legalName,
        tradeName: c.tradeName,
        taxId: c.taxId,
        email: c.email,
        isActive: c.isActive,
        approvalStatus: c.approvalStatus,
      })),
      req,
    ),
    verifiedCount: companies.filter((c) => c.approvalStatus === 1).length,
    pendingCount: companies.filter((c) => c.approvalStatus === 0).length,
  });
};

const approveCompany: Handler = (req) => {
  const company = findCompany(req.params.id);
  if (!company) return fail(404, "Loja não encontrada");
  company.approvalStatus = 1;
  company.isActive = true;
  saveDb();
  return noContent();
};

function isThisMonth(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  return (
    date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
  );
}

function companySummaries(labels: LabelsRecord[]) {
  return getDb().companies.map((company) => {
    const own = labels.filter((l) => l.companyId === company.id);
    return {
      companyId: company.id,
      companyName: company.tradeName,
      approvalStatus: company.approvalStatus,
      approvalStatusDescription:
        ["WaitingApproval", "Approved", "Rejected"][company.approvalStatus] ?? null,
      createdAt: company.createdAt,
      labelCount: own.length,
      lastLabelDate: own[0]?.createdAt ?? null,
    };
  });
}

const companiesDashboard: Handler = (req) => {
  const labels = companyLabels(scopeCompanyId(req));
  return ok({
    totalLabelsInSystem: labels.length,
    labelsGeneratedThisMonth: labels.filter((l) => isThisMonth(l.createdAt)).length,
    totalCompanies: getDb().companies.length,
    companySummaries: companySummaries(labels).map((s) => ({
      companyId: s.companyId,
      companyName: s.companyName,
      labelCount: s.labelCount,
      lastLabelDate: s.lastLabelDate ?? s.createdAt,
    })),
  });
};

const getCompany: Handler = (req) => {
  const company = findCompany(req.params.id);
  if (!company) return fail(404, "Loja não encontrada");
  return ok(company);
};

const updateCompany: Handler = (req) => {
  const company = findCompany(req.params.id);
  if (!company) return fail(404, "Loja não encontrada");
  const body = req.body as Record<string, never>;

  for (const field of ["businessName", "tradeName", "email", "socialMedia", "websiteUrl"] as const) {
    if (body[field] !== undefined) company[field] = body[field];
  }
  if (body.businessName) company.legalName = body.businessName;
  if (body.address) company.address = { ...company.address, ...(body.address as object) } as MockCompany["address"];
  if (Array.isArray(body.phoneNumbers)) {
    company.phoneNumbers = (body.phoneNumbers as MockCompany["phoneNumbers"] & object).map((p) => ({
      ...p,
      id: random.uuid(),
    }));
  }
  if (Array.isArray(body.providedServiceIds)) {
    company.companyProvidedServices = (body.providedServiceIds as number[]).map((id) => ({
      id: random.uuid(),
      providedServiceId: id,
      isActive: true,
    }));
  }
  if (Array.isArray(body.openingHours)) {
    company.openingHours = (body.openingHours as MockCompany["openingHours"] & object).map((h) => ({
      ...h,
      id: random.uuid(),
    }));
  }
  // Mantém o nome da loja atualizado nos registros ligados a ela.
  getDb().employees.forEach((e) => {
    if (e.companyId === company.id) e.companyName = company.tradeName ?? undefined;
  });
  saveDb();
  return noContent();
};

const registerCompany: Handler = (req) => {
  const db = getDb();
  const body = req.body as Record<string, never>;
  const email = text(body.email);
  if (db.companies.some((c) => c.email?.toLowerCase() === email)) {
    return fail(409, "E-mail já cadastrado", "Já existe uma loja cadastrada com este e-mail.");
  }
  const id = random.uuid();
  const company: MockCompany = {
    id,
    businessName: body.legalName,
    legalName: body.legalName,
    tradeName: body.tradeName,
    taxId: String(body.taxId ?? "").replace(/\D/g, ""),
    email: body.email,
    isActive: true,
    approvalStatus: 0,
    createdAt: new Date().toISOString(),
    responsible: body.responsibleName ?? body.tradeName ?? "Responsável",
    socialMedia: body.socialMedia ?? null,
    websiteUrl: body.websiteUrl ?? null,
    address: { id: random.uuid(), ...(body.address as object) } as MockCompany["address"],
    phoneNumbers: ((body.phoneNumbers ?? []) as MockCompany["phoneNumbers"] & object).map((p) => ({
      ...p,
      id: random.uuid(),
    })),
    companyProvidedServices: ((body.providedServiceIds ?? []) as number[]).map((sid) => ({
      id: random.uuid(),
      providedServiceId: sid,
      isActive: true,
    })),
    openingHours: ((body.openingHours ?? []) as { day: number; start: string; end: string }[]).map((h) => ({
      id: random.uuid(),
      day: h.day,
      start: h.start,
      end: h.end,
      isActive: true,
    })),
  };
  db.companies.push(company);
  saveDb();
  return ok({ id }, 201);
};

// ---------------------------------------------------------------------------
// Painel administrativo
// ---------------------------------------------------------------------------

const adminPanel: Handler = (req) => {
  const from = req.query.DateFrom ? new Date(String(req.query.DateFrom)).getTime() : -Infinity;
  const to = req.query.DateTo ? new Date(String(req.query.DateTo)).getTime() : Infinity;
  const labels = getDb().labels.filter((l) => {
    const time = new Date(l.createdAt).getTime();
    return time >= from && time <= to;
  });
  const companies = getDb().companies;
  return ok({
    totalLabelsInSystem: labels.length,
    labelsGeneratedThisMonth: labels.filter((l) => isThisMonth(l.createdAt)).length,
    totalCompanies: companies.length,
    verifiedCompanies: companies.filter((c) => c.approvalStatus === 1).length,
    pendingCompanies: companies.filter((c) => c.approvalStatus === 0).length,
    rejectedCompanies: companies.filter((c) => c.approvalStatus === 2).length,
    companySummaries: companySummaries(labels),
  });
};

// ---------------------------------------------------------------------------
// Clientes e veículos
// ---------------------------------------------------------------------------

const listCustomersPaged: Handler = (req) => {
  const q = req.query;
  const name = q.Name ?? q.name;
  const plate = q.LicensePlate ?? q.licensePlate;
  const customers = [...getDb().customers]
    .filter(
      (c) =>
        (!name || contains(c.name, name)) &&
        (!plate || c.vehicles.some((v) => contains(v.licensePlate, plate))),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  return ok({
    ...paginate(customers, req),
    approvedCount: customers.filter((c) => c.approvalStatus === 1).length,
    pendingCount: customers.filter((c) => c.approvalStatus === 0).length,
    rejectedCount: customers.filter((c) => c.approvalStatus === 2).length,
  });
};

const searchCustomers: Handler = (req) => {
  const query = req.query.name ?? req.query.search ?? "";
  return ok(
    getDb().customers.filter(
      (c) =>
        contains(c.name, query) ||
        c.vehicles.some((v) => contains(v.licensePlate, query)),
    ),
  );
};

const getCustomer: Handler = (req) => {
  const customer = getDb().customers.find((c) => c.id === req.params.id);
  return customer ? ok(customer) : fail(404, "Cliente não encontrado");
};

const PLATE = /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/;

/** Carro com as etiquetas (formato lido pela tela do carro). */
function vehicleView(vehicle: CustomerVehicle) {
  return {
    ...vehicle,
    labels: getDb()
      .labels.filter((l) => l.vehicleId === vehicle.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

/** Buscas de placa da sessão (GET /vehicles/recentSearches), só em memória. */
const plateSearches: {
  id: string;
  licensePlate: string;
  found: boolean;
  searchedAt: string;
  vehicleId: string | null;
  vehicleBrand: string | null;
  vehicleModel: string | null;
  customerName: string | null;
  employeeId: null;
  employeeName: null;
}[] = [];

const logPlateSearch = (
  req: MockRequest,
  plate: string,
  vehicle?: { id: string; brand: string; model: string } | null,
) => {
  if (String(req.query.trackSearch) === "false") return;
  plateSearches.unshift({
    id: `busca-${Date.now()}-${plateSearches.length}`,
    licensePlate: plate,
    found: !!vehicle,
    searchedAt: new Date().toISOString(),
    vehicleId: vehicle?.id ?? null,
    vehicleBrand: vehicle?.brand ?? null,
    vehicleModel: vehicle?.model ?? null,
    customerName: null,
    employeeId: null,
    employeeName: null,
  });
};

const recentPlateSearches: Handler = (req) =>
  ok(plateSearches.slice(0, Math.min(Math.max(Number(req.query.limit) || 10, 1), 50)));

const getVehicle: Handler = (req) => {
  const key = req.params.id.toUpperCase();
  const vehicle = allVehicles().find(
    (v) => v.id === req.params.id || v.licensePlate === key,
  );
  const byPlate = vehicle?.id !== req.params.id;
  if (vehicle) {
    if (byPlate) logPlateSearch(req, key, vehicle);
    return ok(vehicleView(vehicle));
  }

  if (key === NOT_FOUND_PLATE || !PLATE.test(key)) {
    if (PLATE.test(key)) logPlateSearch(req, key, null);
    return fail(404, "Veículo não encontrado");
  }

  // Qualquer outra placa válida ganha um carro (e dono) fictício.
  const customer = buildCustomerWithVehicle(random, key);
  getDb().customers.push(customer);
  saveDb();
  logPlateSearch(req, key, customer.vehicles[0]);
  return ok(vehicleView(customer.vehicles[0]));
};

const createVehicle: Handler = (req) => {
  const body = req.body as Record<string, never>;
  const licensePlate = String(body.licensePlate ?? "").toUpperCase();
  if (allVehicles().some((v) => v.licensePlate === licensePlate)) {
    return fail(409, "Placa já cadastrada", `Já existe um veículo com a placa ${licensePlate}.`);
  }
  const customer = buildCustomerWithVehicle(random, licensePlate);
  Object.assign(customer.vehicles[0], {
    brand: body.brand,
    model: body.model,
    year: Number(body.year),
    currentMileage: Number(body.currentMileage),
    lastEvaluationMileage: Number(body.currentMileage),
  });
  getDb().customers.push(customer);
  saveDb();
  return ok(customer.vehicles[0], 201);
};

const ownerOf = (vehicleId: string) =>
  getDb().customers.find((c) => c.vehicles.some((v) => v.id === vehicleId));

/** Aprova o cliente e os carros dele (passo 1 da Nova etiqueta). */
const approveCustomer: Handler = (req) => {
  const customer = getDb().customers.find((c) => c.id === req.params.id);
  if (!customer) return fail(404, "Cliente não encontrado");
  const now = new Date().toISOString();
  customer.approvalStatus = 1;
  customer.approvalStatusDescription = "Aprovado";
  customer.vehicles.forEach((v) => {
    v.approvalStatus = 1;
    v.approvalStatusDescription = "Aprovado";
    v.approvalDate = now;
  });
  saveDb();
  return noContent();
};

const approveVehicle: Handler = (req) => {
  const vehicle = allVehicles().find((v) => v.id === req.params.id);
  if (!vehicle) return fail(404, "Veículo não encontrado");
  vehicle.approvalStatus = 1;
  vehicle.approvalStatusDescription = "Aprovado";
  vehicle.approvalDate = new Date().toISOString();
  saveDb();
  return noContent();
};

const updateVehicle: Handler = (req) => {
  const vehicle = allVehicles().find((v) => v.id === req.params.id);
  if (!vehicle) return fail(404, "Veículo não encontrado");
  const body = req.body as Record<string, unknown>;
  const plate = String(body.licensePlate ?? vehicle.licensePlate).toUpperCase();
  if (plate !== vehicle.licensePlate && allVehicles().some((v) => v.licensePlate === plate)) {
    return fail(409, "Placa já cadastrada", `Já existe um veículo com a placa ${plate}.`);
  }
  vehicle.licensePlate = plate;
  if (body.brand) vehicle.brand = String(body.brand);
  if (body.model) vehicle.model = String(body.model);
  if (body.year) vehicle.year = Number(body.year);
  saveDb();
  return noContent();
};

// ---------------------------------------------------------------------------
// Funcionários
// ---------------------------------------------------------------------------

/** Só os campos que a API devolve (Employee). */
const publicEmployee = (e: MockEmployee) => ({
  id: e.id,
  name: e.name,
  email: e.email,
  companyId: e.companyId,
  companyName: e.companyName,
  isActive: e.isActive,
  hasProfilePhoto: false,
});

function visibleEmployees(req: MockRequest) {
  const companyId =
    scopeCompanyId(req) ??
    ((req.query.companyId ?? req.query.serviceCenterId) as string | undefined);
  return getDb()
    .employees.filter(
      (e) =>
        (String(req.query.includeInactive) === "true" ||
          (String(req.query.isActive) === "false" ? !e.isActive : e.isActive)) &&
        (!companyId || e.companyId === companyId),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}

const listEmployeesPaged: Handler = (req) => {
  const employees = visibleEmployees(req).filter(
    (e) => !req.query.name || contains(e.name, req.query.name),
  );
  return ok(paginate(employees.map(publicEmployee), req));
};

const searchEmployees: Handler = (req) =>
  ok(
    visibleEmployees(req)
      .filter(
        (e) =>
          !req.query.name ||
          contains(e.name, req.query.name) ||
          contains(e.companyName, req.query.name),
      )
      .map(publicEmployee),
  );

const createEmployee: Handler = (req) => {
  const body = req.body as Record<string, string>;
  const email = text(body.email);
  const db = getDb();
  if (db.employees.some((e) => e.isActive && e.email.toLowerCase() === email)) {
    return fail(409, "E-mail já cadastrado", "Já existe um funcionário com este e-mail.");
  }
  const companyId = body.companyId || scopeCompanyId(req) || MAIN_COMPANY_ID;
  const company = findCompany(companyId);
  db.employees.push({
    id: random.uuid(),
    name: body.name,
    email: body.email.trim(),
    role: 1,
    companyName: company?.tradeName ?? undefined,
    serviceCenterId: companyId,
    companyId,
    isActive: true,
    taxId: (body.taxId ?? "").replace(/\D/g, ""),
    createdAt: new Date().toISOString(),
    roleName: "Trocador",
  });
  saveDb();
  return noContent();
};

const updateEmployee: Handler = (req) => {
  const employee = getDb().employees.find((e) => e.id === req.params.id);
  if (!employee) return fail(404, "Funcionário não encontrado");
  const body = req.body as Record<string, string>;
  if (body.email) {
    const email = text(body.email);
    const taken = getDb().employees.some(
      (e) => e.id !== employee.id && e.isActive && e.email.toLowerCase() === email,
    );
    if (taken) return fail(409, "E-mail já cadastrado", "Já existe um funcionário com este e-mail.");
    employee.email = body.email.trim();
  }
  if (body.name) employee.name = body.name.trim();
  if (body.taxId) employee.taxId = body.taxId.replace(/\D/g, "");
  saveDb();
  return noContent();
};

const deleteEmployee: Handler = (req) => {
  const employee = getDb().employees.find((e) => e.id === req.params.id);
  if (!employee) return fail(404, "Funcionário não encontrado");
  employee.isActive = false;
  saveDb();
  return noContent();
};

// ---------------------------------------------------------------------------
// Etiquetas
// ---------------------------------------------------------------------------

const EDIT_WINDOW_MS = 24 * 60 * 60 * 1000;

const listLabels: Handler = (req) => {
  const q = req.query;
  const from = q.dateFrom ? new Date(String(q.dateFrom)).getTime() : -Infinity;
  const to = q.dateTo ? new Date(String(q.dateTo)).getTime() : Infinity;
  const companyId = scopeCompanyId(req) ?? (q.companyId as string | undefined);

  const labels = getDb()
    .labels.filter((l) => {
      const date = new Date(l.createdAt);
      return (
        (!companyId || l.companyId === companyId) &&
        (!q.employeeName || contains(l.employeeName, q.employeeName)) &&
        (!q.employeeId || l.employeeId === q.employeeId) &&
        (!q.vehicleId || l.vehicleId === q.vehicleId) &&
        (!q.licensePlate || contains(l.vehicleLicensePlate, q.licensePlate)) &&
        date.getTime() >= from &&
        date.getTime() <= to &&
        (!q.month || date.getMonth() + 1 === Number(q.month)) &&
        (!q.year || date.getFullYear() === Number(q.year))
      );
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return ok(paginate(labels, req));
};

function buildItems(labelId: string, createdAt: string, mileage: number, items: LabelItemInput[]) {
  return items.map((item) =>
    buildItem(random, {
      labelId,
      serviceId: Number(item.maintenanceType),
      createdAt,
      mileage,
      brand: item.brand,
      specification: item.specification ?? "Conforme manual do fabricante",
      composition: item.composition ?? null,
      viscosity: item.viscosity ?? null,
      packageType: item.type ?? null,
      nextChangeInKm: Number(item.nextChangeInKm),
      nextChangeDate: item.nextChangeDate ?? null,
    }),
  );
}

function touchVehicle(vehicleId: string, mileage: number, date: string) {
  const vehicle = allVehicles().find((v) => v.id === vehicleId);
  if (!vehicle) return;
  vehicle.currentMileage = Math.max(vehicle.currentMileage ?? 0, mileage);
  vehicle.lastEvaluationDate = date;
  vehicle.lastEvaluationMileage = mileage;
}

const createLabel: Handler = (req) => {
  const db = getDb();
  const body = req.body as Record<string, unknown>;
  const vehicleId = req.headers.vehicleid || String(body.vehicleId ?? "");
  const vehicle = allVehicles().find((v) => v.id === vehicleId);
  if (!vehicle) return fail(404, "Veículo não encontrado");
  if (ownerOf(vehicleId)?.approvalStatus !== 1 || vehicle.approvalStatus !== 1) {
    return fail(
      400,
      "Cliente pendente",
      "Aprove o cliente antes de registrar a etiqueta.",
    );
  }

  const company = findCompany(scopeCompanyId(req) ?? MAIN_COMPANY_ID) ?? db.companies[0];
  const requestedEmployee = body.employeeId
    ? db.employees.find((e) => e.id === body.employeeId && e.companyId === company.id)
    : undefined;
  const employee =
    requestedEmployee ??
    db.employees.find((e) => e.companyId === company.id && e.isActive && e.roleName === "Gerente") ??
    db.employees.find((e) => e.companyId === company.id && e.isActive);
  const mileage = Number(body.mileage ?? vehicle.currentMileage);
  const createdAt = new Date().toISOString();
  const labelId = random.uuid();

  const items: LabelItemInput[] = Array.isArray(body.itemsApplied)
    ? (body.itemsApplied as LabelItemInput[])
    : [
        {
          maintenanceType: 1,
          brand: String(body.brand ?? "Lubrax"),
          specification: String(body.specification ?? "API SP"),
          type: String(body.type ?? "Litro"),
          nextChangeInKm: Number(body.nextChangeInKm ?? mileage + 10000),
        },
      ];

  const label: LabelsRecord = {
    id: labelId,
    vehicleId,
    employeeId: employee?.id ?? random.uuid(),
    companyId: company.id,
    vehicleLicensePlate: vehicle.licensePlate,
    employeeName: employee?.name ?? company.responsible,
    companyName: company.tradeName ?? "",
    createdAt,
    mileage,
    itemsApplied: buildItems(labelId, createdAt, mileage, items),
  };
  db.labels.unshift(label);
  touchVehicle(vehicleId, mileage, createdAt);
  saveDb();
  return ok(label, 201);
};

const canEditLabel: Handler = (req) => {
  const label = getDb().labels.find((l) => l.id === req.params.id);
  if (!label) return fail(404, "Etiqueta não encontrada");
  return ok({ canEdit: Date.now() - new Date(label.createdAt).getTime() < EDIT_WINDOW_MS });
};

const updateLabel: Handler = (req) => {
  const label = getDb().labels.find((l) => l.id === req.params.id);
  if (!label) return fail(404, "Etiqueta não encontrada");
  if (Date.now() - new Date(label.createdAt).getTime() >= EDIT_WINDOW_MS) {
    return fail(400, "Prazo de edição encerrado", "A etiqueta só pode ser editada nas primeiras 24 horas.");
  }
  const body = req.body as { mileage?: number; itemsApplied?: LabelItemInput[] };
  if (body.mileage !== undefined) label.mileage = Number(body.mileage);
  if (Array.isArray(body.itemsApplied)) {
    label.itemsApplied = buildItems(label.id, label.createdAt, label.mileage, body.itemsApplied);
  }
  touchVehicle(label.vehicleId, label.mileage, label.createdAt);
  saveDb();
  return ok(label);
};

const labelsByVehicle: Handler = (req) =>
  ok(getDb().labels.filter((l) => l.vehicleId === req.params.id));

const labelsByEmployee: Handler = (req) =>
  ok(getDb().labels.filter((l) => l.employeeId === req.params.id));

// ---------------------------------------------------------------------------
// Catálogos de manutenção
// ---------------------------------------------------------------------------

const nextChangePolicy: Handler = (req) => {
  const serviceId = Number(req.query.providedServiceId);
  const currentMileage = Number(req.query.currentMileage) || 0;
  const composition = (req.query.composition as string | undefined) ?? null;
  const interval = serviceInterval(serviceId, composition);
  const min = Math.round(interval.km * 0.8);
  const max = Math.round(interval.km * 1.2);
  return ok({
    providedServiceId: serviceId,
    composition,
    currentMileage,
    minNextChangeInKm: min,
    maxNextChangeInKm: max,
    suggestedNextChangeInKm: interval.km,
    minimumAbsoluteNextChangeInKm: currentMileage + min,
    maximumAbsoluteNextChangeInKm: currentMileage + max,
    suggestedAbsoluteNextChangeInKm: currentMileage + interval.km,
    intervalMonths: interval.months,
  });
};

// ---------------------------------------------------------------------------
// Pagamentos
// ---------------------------------------------------------------------------

function filteredPayments(req: MockRequest) {
  const q = req.query;
  const companyId = scopeCompanyId(req) ?? ((q.CompanyId ?? q.companyId) as string | undefined);
  return getDb()
    .payments.filter((p) => {
      const date = new Date(p.createdAt);
      return (
        (!companyId || p.companyId === companyId) &&
        (!q.Status || p.status === Number(q.Status)) &&
        (!q.Month || date.getMonth() + 1 === Number(q.Month)) &&
        (!q.Year || date.getFullYear() === Number(q.Year))
      );
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

const listPayments: Handler = (req) => ok(paginate(filteredPayments(req), req));

const paymentSummary: Handler = (req) => {
  const payments = filteredPayments({ ...req, query: { companyId: req.query.companyId } });
  return ok({
    paidPaymentsCount: payments.filter((p) => p.status === 2).length,
    pendingPaymentsCount: payments.filter((p) => p.status === 1).length,
    overduePaymentsCount: payments.filter((p) => p.status === 3).length,
  });
};

const paymentStatuses: Handler = () =>
  ok([
    { id: 1, name: "Pending" },
    { id: 2, name: "Paid" },
    { id: 3, name: "Overdue" },
  ]);

// Cópia local dos rótulos (importar de paymentsService criaria um ciclo com o axios).
const PAYMENT_METHODS: Record<number, string> = {
  1: "Pix",
  2: "Boleto",
  3: "Cartão de crédito",
  4: "Cartão de débito",
  5: "Transferência bancária",
};
const PAYMENT_STATUSES: Record<number, string> = { 1: "Pendente", 2: "Pago", 3: "Vencido" };

const exportPayments: Handler = (req) => {
  const rows = filteredPayments(req).map((p) =>
    [
      p.id,
      p.companyName ?? "",
      p.amount.toFixed(2).replace(".", ","),
      PAYMENT_METHODS[p.paymentMethod] ?? "",
      PAYMENT_STATUSES[p.status] ?? "",
      p.paymentDate ? new Date(p.paymentDate).toLocaleDateString("pt-BR") : "",
      new Date(p.createdAt).toLocaleDateString("pt-BR"),
    ]
      .map((value) => `"${String(value).replace(/"/g, '""')}"`)
      .join(";"),
  );
  const csv = ["Id;Loja;Valor;Forma;Status;Data;Criado em", ...rows].join("\n");
  return ok(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
};

const createPayment: Handler = (req) => {
  const body = req.body as Record<string, never>;
  const company = findCompany(body.companyId);
  if (!company) return fail(400, "Loja inválida", "Escolha a loja da cobrança.");
  const payment: Payment = {
    id: random.uuid(),
    companyId: company.id,
    companyName: company.tradeName,
    paymentDate: body.paymentDate ?? null,
    paymentMethod: Number(body.paymentMethod) || 1,
    status: 1,
    amount: Number(body.amount) || 0,
    createdAt: new Date().toISOString(),
  };
  getDb().payments.unshift(payment);
  saveDb();
  return ok(payment, 201);
};

function withPayment(req: MockRequest, change: (payment: Payment) => void) {
  const payment = getDb().payments.find((p) => p.id === req.params.id);
  if (!payment) return fail(404, "Cobrança não encontrada");
  change(payment);
  saveDb();
  return noContent();
}

const updatePayment: Handler = (req) =>
  withPayment(req, (payment) => {
    const body = req.body as Record<string, never>;
    if (body.amount !== undefined) payment.amount = Number(body.amount);
    if (body.paymentMethod !== undefined) payment.paymentMethod = Number(body.paymentMethod);
    if (body.paymentDate !== undefined) payment.paymentDate = body.paymentDate;
  });

const updatePaymentStatus: Handler = (req) =>
  withPayment(req, (payment) => {
    payment.status = Number(req.body.status) || payment.status;
  });

const payPayment: Handler = (req) =>
  withPayment(req, (payment) => {
    payment.status = 2;
    payment.paymentDate = new Date().toISOString();
  });

// ---------------------------------------------------------------------------
// Tabela de rotas (as mais específicas primeiro)
// ---------------------------------------------------------------------------

type Route = { method: string; pattern: RegExp; keys: string[]; handler: Handler; auth: boolean };

const routes: Route[] = [];

function route(method: string, path: string, handler: Handler, auth = true) {
  const keys: string[] = [];
  const pattern = new RegExp(
    `^${path.replace(/:(\w+)/g, (_, key: string) => {
      keys.push(key);
      return "([^/]+)";
    })}/?$`,
  );
  routes.push({ method, pattern, keys, handler, auth });
}

// Públicas
route("POST", "/companies/login", loginCompany, false);
route("POST", "/admins/login", loginAdmin, false);
route("POST", "/auth/password-recovery", passwordRecovery, false);
route("POST", "/auth/password-recovery/confirm", passwordRecoveryConfirm, false);
route("POST", "/companies", registerCompany, false);

// Admin
route("GET", "/admins/panel", adminPanel);

// Lojas
route("GET", "/companies/dashboard", companiesDashboard);
route("GET", "/companies", listCompanies);
route("GET", "/companies/lookup", (req) =>
  ok(
    getDb()
      .companies.filter((c) => contains(c.tradeName, req.query.name))
      .map((c) => ({
        id: c.id,
        name: c.tradeName,
        approvalStatus: c.approvalStatus,
        approvalStatusDescription:
          ["WaitingApproval", "Approved", "Rejected"][c.approvalStatus] ?? null,
        createdAt: c.createdAt,
      })),
  ),
);
route("POST", "/companies/:id/approve", approveCompany);
route("GET", "/companies/:id", getCompany);
route("PUT", "/companies/:id", updateCompany);

// Clientes e veículos
route("GET", "/customers/list", searchCustomers);
route("GET", "/customers", listCustomersPaged);
route("GET", "/customers/:id", getCustomer);
route("POST", "/vehicles", createVehicle);
route("POST", "/customers/:id/approve", approveCustomer);
route("POST", "/vehicles/:id/approve", approveVehicle);
route("PUT", "/vehicles/:id", updateVehicle);
route("GET", "/vehicles/recentSearches", recentPlateSearches);
route("GET", "/vehicles/:id", getVehicle);

// Funcionários
route("GET", "/employees/list", searchEmployees);
route("GET", "/employees", listEmployeesPaged);
route("POST", "/employees", createEmployee);
route("PUT", "/employees/:id", updateEmployee);
route("PATCH", "/employees/:id", updateEmployee);
route("DELETE", "/employees/:id", deleteEmployee);

// Etiquetas
route("GET", "/labels/history/:id", labelsByEmployee);
route("GET", "/labels/total", (req) =>
  ok((listLabels({ ...req, headers: { ...req.headers, pagesize: "1" } }).data as { totalCount: number }).totalCount),
);
route("GET", "/labels/:id/canEdit", canEditLabel);
route("GET", "/labels", listLabels);
route("POST", "/labels", createLabel);
route("GET", "/labels/:id", labelsByVehicle);
route("PUT", "/labels/:id", updateLabel);

// Catálogos
route("GET", "/maintenanceItems/types", () => ok(PACKAGE_TYPES));
route("GET", "/maintenanceItems/compositions", () => ok(COMPOSITIONS));
route("GET", "/maintenanceItems/viscosities", (req) =>
  ok(
    (VISCOSITIES[Number(req.query.compositionId)] ?? []).map((name, index) => ({
      id: Number(req.query.compositionId) * 10 + index,
      name,
    })),
  ),
);
route("GET", "/maintenanceItems/nextChangePolicy", nextChangePolicy);

// Pagamentos
route("GET", "/payments/summary", paymentSummary);
route("GET", "/payments/statuses", paymentStatuses);
route("GET", "/payments/export/bankslip", exportPayments);
route("GET", "/payments", listPayments);
route("POST", "/payments", createPayment);
route("PUT", "/payments/:id", updatePayment);
route("PATCH", "/payments/:id/status", updatePaymentStatus);
route("POST", "/payments/:id/pay", payPayment);

export function handle(req: Omit<MockRequest, "params">): MockResponse {
  for (const r of routes) {
    if (r.method !== req.method) continue;
    const match = r.pattern.exec(req.path);
    if (!match) continue;
    if (r.auth && !req.session) {
      return fail(401, "Unauthorized");
    }
    const params = Object.fromEntries(
      r.keys.map((key, i) => [key, decodeURIComponent(match[i + 1])]),
    );
    return r.handler({ ...req, params });
  }
  return fail(501, "Rota não simulada", `${req.method} ${req.path} não existe na versão MOCK TEST.`);
}

/** Exposto para o selo MOCK TEST. */
export const mockInfo = {
  companiesForLogin: () =>
    getDb()
      .companies.filter((c) => c.approvalStatus !== 2)
      .slice(0, 4)
      .map((c) => ({ name: c.tradeName, email: c.email, status: c.approvalStatus })),
  samplePlates: (): string[] => {
    const mainVehicleIds = new Set(
      getDb().labels.filter((l) => l.companyId === MAIN_COMPANY_ID).map((l) => l.vehicleId),
    );
    return allVehicles()
      .filter((v) => mainVehicleIds.has(v.id))
      .slice(0, 4)
      .map((v) => v.licensePlate);
  },
};

