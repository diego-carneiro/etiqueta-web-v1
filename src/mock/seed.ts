/**
 * Gerador do banco fictício da versão MOCK TEST.
 *
 * Os dados são determinísticos (mesma semente → mesmos registros) e as datas
 * são relativas ao momento da geração, para que o painel sempre mostre
 * etiquetas "do mês", etiquetas editáveis (últimas 24h), cobranças vencidas etc.
 */
import type { Customer, CustomerVehicle } from "@/api/services/customerService";
import type { Employee } from "@/api/services/employeeService";
import type { CompanyDetails } from "@/api/services/companiesService";
import type { ItemApplied, LabelsRecord } from "@/api/services/labelsService";
import type { Payment } from "@/api/services/paymentsService";
import { findMaintenanceService } from "@/lib/maintenanceServices";

// ---------------------------------------------------------------------------
// Tipos do banco
// ---------------------------------------------------------------------------

export type MockCompany = CompanyDetails & {
  approvalStatus: number;
  createdAt: string;
  /** Nome de quem "entra" no painel (responsável da loja). */
  responsible: string;
};

export type MockEmployee = Employee & {
  role: number;
  serviceCenterId: string;
  companyId: string;
  taxId: string;
  createdAt: string;
  /** Função exibida na Web Loja (sem campo na API real). */
  roleName: "Gerente" | "Trocador";
};

export type MockDb = {
  version: number;
  seededAt: string;
  companies: MockCompany[];
  employees: MockEmployee[];
  customers: Customer[];
  labels: LabelsRecord[];
  payments: Payment[];
};

export const DB_VERSION = 3;

/** Loja principal: qualquer e-mail não cadastrado entra nela. */
export const MAIN_COMPANY_ID = "c0a80001-0000-4000-8000-000000000001";
export const MAIN_COMPANY_EMAIL = "loja@exemplo.com.br";
export const PENDING_COMPANY_EMAIL = "pendente@exemplo.com.br";
export const ADMIN_EMAIL = "admin@exemplo.com.br";
/** Placa reservada para demonstrar o aviso "Carro não encontrado". */
export const NOT_FOUND_PLATE = "ZZZ9Z99";

// ---------------------------------------------------------------------------
// Aleatoriedade determinística
// ---------------------------------------------------------------------------

export function createRandom(seed: number) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) =>
    Math.floor(next() * (max - min + 1)) + min;
  const pick = <T>(list: readonly T[]): T => list[int(0, list.length - 1)];
  const chance = (probability: number) => next() < probability;
  const uuid = () => {
    const hex = () => int(0, 15).toString(16);
    const block = (size: number) => Array.from({ length: size }, hex).join("");
    return `${block(8)}-${block(4)}-4${block(3)}-${pick(["8", "9", "a", "b"])}${block(3)}-${block(12)}`;
  };
  return { next, int, pick, chance, uuid };
}

export type Random = ReturnType<typeof createRandom>;

// ---------------------------------------------------------------------------
// Catálogos
// ---------------------------------------------------------------------------

const FIRST_NAMES = [
  "Ana", "Bruno", "Carla", "Diego", "Eduardo", "Fernanda", "Gabriel", "Helena",
  "Igor", "Juliana", "Kleber", "Larissa", "Marcos", "Natália", "Otávio",
  "Paula", "Rafael", "Sabrina", "Thiago", "Vanessa", "Wagner", "Yasmin",
  "André", "Beatriz", "Caio", "Daniela", "Felipe", "Gustavo", "Isabela",
  "João", "Lucas", "Mariana", "Pedro", "Renata", "Sérgio", "Tatiane",
];

const LAST_NAMES = [
  "Silva", "Santos", "Oliveira", "Souza", "Lima", "Pereira", "Ferreira",
  "Almeida", "Costa", "Rodrigues", "Gomes", "Martins", "Araújo", "Barbosa",
  "Ribeiro", "Carvalho", "Rocha", "Moreira", "Mendes", "Teixeira", "Cardoso",
  "Nascimento", "Correia", "Dias", "Monteiro", "Freitas",
];

const CARS: { brand: string; models: string[] }[] = [
  { brand: "Volkswagen", models: ["Gol", "Polo", "Virtus", "T-Cross", "Nivus", "Saveiro", "Jetta"] },
  { brand: "Chevrolet", models: ["Onix", "Onix Plus", "Tracker", "S10", "Spin", "Cruze"] },
  { brand: "Fiat", models: ["Argo", "Mobi", "Cronos", "Strada", "Toro", "Pulse", "Uno"] },
  { brand: "Hyundai", models: ["HB20", "HB20S", "Creta", "Tucson"] },
  { brand: "Toyota", models: ["Corolla", "Yaris", "Hilux", "Corolla Cross", "Etios"] },
  { brand: "Honda", models: ["Civic", "City", "HR-V", "Fit", "WR-V"] },
  { brand: "Renault", models: ["Kwid", "Sandero", "Duster", "Logan", "Oroch"] },
  { brand: "Jeep", models: ["Renegade", "Compass", "Commander"] },
  { brand: "Nissan", models: ["Kicks", "Versa", "Frontier"] },
  { brand: "Ford", models: ["Ka", "EcoSport", "Ranger", "Territory"] },
];

// FuelTypeEnum: 3 Flex, 1 Gasolina, 4 Diesel, 7 Híbrido.
const FUELS = [3, 3, 3, 1, 4, 7];
const COLORS = ["Prata", "Branco", "Preto", "Cinza", "Vermelho", "Azul"];

const STORES: {
  tradeName: string;
  legalSuffix: string;
  city: string;
  state: string;
  neighborhood: string;
  street: string;
  postalCode: string;
  ddd: number;
}[] = [
  { tradeName: "Auto Center Fundador", legalSuffix: "Serviços Automotivos Ltda", city: "São Paulo", state: "SP", neighborhood: "Vila Mariana", street: "Rua Domingos de Morais", postalCode: "04010-100", ddd: 11 },
  { tradeName: "Troca Rápida Paulista", legalSuffix: "Lubrificantes Ltda", city: "São Paulo", state: "SP", neighborhood: "Bela Vista", street: "Avenida Paulista", postalCode: "01310-100", ddd: 11 },
  { tradeName: "Óleo & Cia Campinas", legalSuffix: "Comércio de Lubrificantes Eireli", city: "Campinas", state: "SP", neighborhood: "Cambuí", street: "Avenida Norte-Sul", postalCode: "13025-320", ddd: 19 },
  { tradeName: "Lubri Max Santos", legalSuffix: "Auto Peças Ltda", city: "Santos", state: "SP", neighborhood: "Gonzaga", street: "Avenida Ana Costa", postalCode: "11060-002", ddd: 13 },
  { tradeName: "Box Troca Curitiba", legalSuffix: "Serviços Automotivos Ltda", city: "Curitiba", state: "PR", neighborhood: "Batel", street: "Avenida do Batel", postalCode: "80420-090", ddd: 41 },
  { tradeName: "Mega Óleo BH", legalSuffix: "Comércio e Serviços Ltda", city: "Belo Horizonte", state: "MG", neighborhood: "Savassi", street: "Rua Pernambuco", postalCode: "30130-150", ddd: 31 },
  { tradeName: "Rio Lub Express", legalSuffix: "Lubrificação Automotiva Ltda", city: "Rio de Janeiro", state: "RJ", neighborhood: "Botafogo", street: "Rua Voluntários da Pátria", postalCode: "22270-010", ddd: 21 },
  { tradeName: "Posto & Troca Sorocaba", legalSuffix: "Auto Serviços Ltda", city: "Sorocaba", state: "SP", neighborhood: "Campolim", street: "Avenida Antônio Carlos Comitre", postalCode: "18047-620", ddd: 15 },
  { tradeName: "Ribeirão Auto Óleo", legalSuffix: "Comércio de Peças Ltda", city: "Ribeirão Preto", state: "SP", neighborhood: "Jardim Irajá", street: "Avenida Presidente Vargas", postalCode: "14020-260", ddd: 16 },
  { tradeName: "Floripa Lubrificantes", legalSuffix: "Serviços Automotivos Ltda", city: "Florianópolis", state: "SC", neighborhood: "Trindade", street: "Rua Lauro Linhares", postalCode: "88036-001", ddd: 48 },
  { tradeName: "Goiânia Troca de Óleo", legalSuffix: "Auto Center Ltda", city: "Goiânia", state: "GO", neighborhood: "Setor Bueno", street: "Avenida T-9", postalCode: "74215-025", ddd: 62 },
  { tradeName: "Recife Lub Center", legalSuffix: "Lubrificantes do Nordeste Ltda", city: "Recife", state: "PE", neighborhood: "Boa Viagem", street: "Avenida Conselheiro Aguiar", postalCode: "51020-020", ddd: 81 },
  { tradeName: "Porto Alegre Óleo Express", legalSuffix: "Comércio Automotivo Ltda", city: "Porto Alegre", state: "RS", neighborhood: "Moinhos de Vento", street: "Rua Padre Chagas", postalCode: "90570-080", ddd: 51 },
  { tradeName: "Brasília Auto Lub", legalSuffix: "Serviços e Peças Ltda", city: "Brasília", state: "DF", neighborhood: "Asa Sul", street: "SCLS 410 Bloco C", postalCode: "70276-530", ddd: 61 },
];

/** Status de aprovação de cada loja, na ordem de STORES. */
const STORE_STATUS = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 2];

export const COMPOSITIONS = [
  { id: 1, name: "Sintético" },
  { id: 2, name: "Semissintético" },
  { id: 3, name: "Mineral" },
];

export const VISCOSITIES: Record<number, string[]> = {
  1: ["0W-20", "0W-30", "5W-30", "5W-40"],
  2: ["5W-30", "10W-30", "10W-40", "15W-40"],
  3: ["15W-40", "20W-50", "25W-60"],
};

export const PACKAGE_TYPES = [
  { id: 1, name: "Litro" },
  { id: 2, name: "Granel" },
  { id: 3, name: "Unidade" },
];

/** Embalagem padrão de itens que não são óleo (filtros são vendidos por unidade). */
const FILTER_SERVICES = [2, 7, 8, 9];
const defaultPackage = (serviceId: number) =>
  FILTER_SERVICES.includes(serviceId) ? "Unidade" : "Litro";

const BRANDS_BY_SERVICE: Record<number, string[]> = {
  1: ["Mobil Super", "Shell Helix", "Castrol Magnatec", "Lubrax", "Petronas Syntium", "Ipiranga F1 Master", "Motul 8100", "Valvoline"],
  2: ["Tecfil", "Mann-Filter", "Fram", "Bosch", "Wega", "Mahle"],
  3: ["Castrol Transmax", "Mobil Delvac", "Shell Spirax", "Lubrax Gear", "Motul Gear"],
  4: ["Castrol ATF", "Mobil ATF 220", "Lubrax ATF", "Valvoline ATF"],
  5: ["Bosch", "Varga", "TRW", "Castrol"],
  6: ["Paraflu", "Repsol", "Valvoline", "Wurth"],
  7: ["Tecfil", "Mann-Filter", "Fram", "Wega", "Mahle"],
  8: ["Tecfil", "Bosch", "Mann-Filter", "Fram"],
  9: ["Tecfil", "Mann-Filter", "Wega", "Bosch"],
  10: ["Castrol Axle", "Mobilube", "Lubrax Gear"],
  11: ["Castrol Transmax", "Mobil ATF", "Motul Gear"],
};

const SPECS_BY_SERVICE: Record<number, string[]> = {
  1: ["API SP", "API SN Plus", "ACEA A3/B4", "dexos1 Gen 3", "VW 508.00", "ILSAC GF-6A"],
  2: ["Rosca M20x1,5", "Elemento filtrante", "Blindado"],
  3: ["API GL-4", "API GL-5", "SAE 75W-90"],
  4: ["Dexron III", "Dexron VI"],
  5: ["DOT 4", "DOT 3", "DOT 5.1"],
  6: ["Orgânico rosa", "Concentrado", "Pronto uso"],
  7: ["Painel", "Cilíndrico"],
  8: ["Linha flex", "Linha diesel"],
  9: ["Carvão ativado", "Antipólen"],
  10: ["API GL-5", "SAE 80W-90"],
  11: ["Dexron VI", "SAE 75W-90"],
};

/** Intervalo (km e meses) da próxima troca por serviço. */
export function serviceInterval(serviceId: number, composition?: string | null) {
  if (serviceId === 1) {
    if (composition === "Mineral") return { km: 5000, months: 6 };
    if (composition === "Semissintético") return { km: 7000, months: 6 };
    return { km: 10000, months: 12 };
  }
  const table: Record<number, { km: number; months: number }> = {
    2: { km: 10000, months: 12 },
    3: { km: 40000, months: 24 },
    4: { km: 40000, months: 24 },
    5: { km: 20000, months: 24 },
    6: { km: 40000, months: 24 },
    7: { km: 15000, months: 12 },
    8: { km: 20000, months: 12 },
    9: { km: 15000, months: 12 },
    10: { km: 40000, months: 24 },
    11: { km: 40000, months: 24 },
  };
  return table[serviceId] ?? { km: 10000, months: 12 };
}

// ---------------------------------------------------------------------------
// Ajudantes de formato
// ---------------------------------------------------------------------------

const DAY = 24 * 60 * 60 * 1000;

const slug = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.|\.$/g, "");

export const addMonths = (iso: string, months: number) => {
  const date = new Date(iso);
  date.setMonth(date.getMonth() + months);
  return date.toISOString();
};

function cnpj(random: Random) {
  const n = Array.from({ length: 12 }, () => random.int(0, 9));
  n[8] = 0;
  n[9] = 0;
  n[10] = 0;
  n[11] = 1;
  const digit = (base: number[], weights: number[]) => {
    const sum = base.reduce((acc, value, i) => acc + value * weights[i], 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  const d1 = digit(n, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digit([...n, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return [...n, d1, d2].join("");
}

function cpf(random: Random) {
  const n = Array.from({ length: 9 }, () => random.int(0, 9));
  const digit = (base: number[]) => {
    const sum = base.reduce((acc, v, i) => acc + v * (base.length + 1 - i), 0);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  const d1 = digit(n);
  const d2 = digit([...n, d1]);
  return [...n, d1, d2].join("");
}

function mobile(random: Random, ddd: number) {
  const number = `9${random.int(6000, 9999)}${random.int(1000, 9999)}`;
  return { ddd, number };
}

function plate(random: Random, used: Set<string>) {
  const letters = "ABCDEFGHJKLMNPRSTUVWXY";
  let value = "";
  do {
    const l = () => letters[random.int(0, letters.length - 1)];
    value = `${l()}${l()}${l()}${random.int(0, 9)}${l()}${random.int(0, 9)}${random.int(0, 9)}`;
  } while (used.has(value) || value === NOT_FOUND_PLATE);
  used.add(value);
  return value;
}

const personName = (random: Random) =>
  `${random.pick(FIRST_NAMES)} ${random.pick(LAST_NAMES)}`;

// ---------------------------------------------------------------------------
// Construtores reutilizados pelos handlers
// ---------------------------------------------------------------------------

export function buildItem(
  random: Random,
  params: {
    labelId: string;
    serviceId: number;
    createdAt: string;
    mileage: number;
    brand?: string;
    specification?: string | null;
    composition?: string | null;
    viscosity?: string | null;
    packageType?: string | null;
    nextChangeInKm?: number;
    /** Data escolhida na Nova etiqueta ("ou em 6/12 meses"). */
    nextChangeDate?: string | null;
  },
): ItemApplied {
  const service = findMaintenanceService(params.serviceId);
  const isOil = !!service?.isOil;
  const composition = isOil
    ? (params.composition ?? random.pick(COMPOSITIONS).name)
    : null;
  const compositionId =
    COMPOSITIONS.find((c) => c.name === composition)?.id ?? 1;
  const interval = serviceInterval(params.serviceId, composition);
  const nextChangeDate =
    params.nextChangeDate ?? addMonths(params.createdAt, interval.months);

  return {
    id: random.uuid(),
    labelId: params.labelId,
    providedServiceId: params.serviceId,
    maintenanceTypeName: service?.backendName ?? null,
    lastChangeDate: params.createdAt,
    lastChangeInKm: params.mileage,
    nextChangeDate,
    nextChangeInKm: params.nextChangeInKm ?? params.mileage + interval.km,
    brand:
      params.brand ?? random.pick(BRANDS_BY_SERVICE[params.serviceId] ?? ["Bosch"]),
    specification:
      params.specification ??
      random.pick(SPECS_BY_SERVICE[params.serviceId] ?? ["Original"]),
    viscosity: isOil
      ? (params.viscosity ?? random.pick(VISCOSITIES[compositionId]))
      : null,
    composition,
    packageType: isOil
      ? (params.packageType ?? random.pick(["Litro", "Litro", "Granel"]))
      : (params.packageType ?? defaultPackage(params.serviceId)),
    isExpired: new Date(nextChangeDate).getTime() < Date.now(),
    status:
      new Date(nextChangeDate).getTime() < Date.now() ? "Vencido" : "Em dia",
  };
}

/** Cria um cliente aprovado com um carro (usado em placas novas). */
export function buildCustomerWithVehicle(
  random: Random,
  licensePlate: string,
  createdAt = new Date().toISOString(),
): Customer {
  const name = personName(random);
  const car = random.pick(CARS);
  const customerId = random.uuid();
  const mileage = random.int(15, 120) * 1000 + random.int(0, 999);
  const phone = mobile(random, 11);
  return {
    id: customerId,
    name,
    email: `${slug(name)}${random.int(1, 99)}@email.com`,
    phoneNumber: `+55 (${phone.ddd}) ${phone.number.slice(0, 5)}-${phone.number.slice(5)}`,
    isActive: true,
    approvalStatus: 1,
    approvalStatusDescription: "Aprovado",
    taxId: cpf(random),
    address: (() => {
      const store = random.pick(STORES);
      return {
        postalCode: store.postalCode,
        street: store.street,
        number: random.int(10, 2500),
        additionalInfo: null,
        neighborhood: store.neighborhood,
        city: store.city,
        state: store.state,
      };
    })(),
    vehicles: [
      {
        id: random.uuid(),
        customerId,
        licensePlate,
        brand: car.brand,
        model: random.pick(car.models),
        year: random.int(2012, 2025),
        fuelType: random.pick(FUELS),
        color: random.pick(COLORS),
        currentMileage: mileage,
        approvalStatus: 1,
        approvalStatusDescription: "Aprovado",
        approvedByEmployeeId: random.uuid(),
        approvalDate: createdAt,
        createdAt,
        lastEvaluationDate: createdAt,
        lastEvaluationMileage: mileage,
        isMain: true,
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Geração do banco
// ---------------------------------------------------------------------------

export function generateDb(now = Date.now()): MockDb {
  const random = createRandom(20261211);
  const iso = (time: number) => new Date(time).toISOString();
  const usedPlates = new Set<string>();

  // ---------------- Lojas ----------------
  const companies: MockCompany[] = STORES.map((store, index) => {
    const id = index === 0 ? MAIN_COMPANY_ID : random.uuid();
    const status = STORE_STATUS[index];
    const responsible = personName(random);
    const phone = mobile(random, store.ddd);
    const email =
      index === 0
        ? MAIN_COMPANY_EMAIL
        : index === 10
          ? PENDING_COMPANY_EMAIL
          : `contato@${slug(store.tradeName).replace(/\./g, "")}.com.br`;
    const handle = slug(store.tradeName).replace(/\./g, "");
    const services = [1, 2, 7, 8, 9, 3, 6, 5].filter(
      (id, i) => i < 3 || random.chance(0.7) || id === 1,
    );
    const createdAt = iso(
      now - (status === 1 ? random.int(200, 420) : random.int(1, 20)) * DAY,
    );

    return {
      id,
      businessName: `${store.tradeName} ${store.legalSuffix}`,
      legalName: `${store.tradeName} ${store.legalSuffix}`,
      tradeName: store.tradeName,
      taxId: cnpj(random),
      email,
      isActive: status !== 2,
      approvalStatus: status,
      createdAt,
      responsible,
      socialMedia: `@${handle}`,
      websiteUrl: `https://www.${handle}.com.br`,
      address: {
        id: random.uuid(),
        postalCode: store.postalCode,
        street: store.street,
        number: random.int(100, 2500),
        additionalInfo: random.pick(["Loja 1", "Box 3", "Galpão A", "Térreo", "Esquina"]),
        neighborhood: store.neighborhood,
        city: store.city,
        state: store.state,
      },
      phoneNumbers: [
        {
          id: random.uuid(),
          countryCode: 55,
          nationalNumber: Number(`${phone.ddd}${phone.number}`),
          extension: 0,
          phoneNumber: `+55${phone.ddd}${phone.number}`,
        },
      ],
      companyProvidedServices: services.map((serviceId) => ({
        id: random.uuid(),
        providedServiceId: serviceId,
        isActive: true,
      })),
      // Segunda a sexta 08:00–18:00 e sábado 08:00–13:00.
      openingHours: [1, 2, 3, 4, 5, 6].map((day) => ({
        id: random.uuid(),
        day,
        start: "08:00:00",
        end: day === 6 ? "13:00:00" : "18:00:00",
        isActive: true,
      })),
    };
  });

  // ---------------- Funcionários ----------------
  const employees: MockEmployee[] = [];
  companies.forEach((company, index) => {
    const count = index === 0 ? 7 : company.approvalStatus === 1 ? random.int(3, 5) : 2;
    const domain = (company.email ?? "loja.com.br").split("@")[1];
    for (let i = 0; i < count; i += 1) {
      const name = i === 0 ? company.responsible : personName(random);
      employees.push({
        id: random.uuid(),
        name,
        email: `${slug(name)}@${domain}`,
        role: 1,
        companyName: company.tradeName ?? undefined,
        serviceCenterId: company.id,
        companyId: company.id,
        isActive: true,
        taxId: cpf(random),
        createdAt: company.createdAt,
        roleName: i === 0 || (i === 1 && count > 4) ? "Gerente" : "Trocador",
      });
    }
  });

  // ---------------- Clientes e carros ----------------
  const customers: Customer[] = [];
  for (let i = 0; i < 64; i += 1) {
    const isPending = i % 9 === 4;
    const customer = buildCustomerWithVehicle(
      random,
      plate(random, usedPlates),
      iso(now - random.int(30, 500) * DAY),
    );
    customer.approvalStatus = isPending ? 0 : 1;
    customer.approvalStatusDescription = isPending ? "Pendente" : "Aprovado";
    customer.vehicles[0].approvalStatus = customer.approvalStatus;
    customer.vehicles[0].approvalStatusDescription =
      customer.approvalStatusDescription;

    if (random.chance(0.3)) {
      const car = random.pick(CARS);
      const second: CustomerVehicle = {
        ...customer.vehicles[0],
        id: random.uuid(),
        licensePlate: plate(random, usedPlates),
        brand: car.brand,
        model: random.pick(car.models),
        year: random.int(2010, 2025),
        fuelType: random.pick(FUELS),
        color: random.pick(COLORS),
        currentMileage: random.int(10, 150) * 1000,
        isMain: false,
      };
      customer.vehicles.push(second);
    }
    customers.push(customer);
  }

  // ---------------- Etiquetas ----------------
  const labels: LabelsRecord[] = [];
  const approvedCompanies = companies.filter((c) => c.approvalStatus === 1);
  // Só carros de clientes aprovados têm etiquetas (pendente nunca foi aprovado).
  const vehicles = customers
    .filter((c) => c.approvalStatus === 1)
    .flatMap((c) => c.vehicles);

  vehicles.forEach((vehicle, vehicleIndex) => {
    // Cada carro tem uma loja "preferida" (a principal fica com mais carros).
    const homeCompany =
      vehicleIndex % 3 === 0
        ? companies[0]
        : approvedCompanies[vehicleIndex % approvedCompanies.length];
    const visits = random.int(1, 5);
    let mileage = Math.max(5000, (vehicle.currentMileage ?? 0) - visits * 9000);
    let time = now - random.int(250, 400) * DAY;

    for (let v = 0; v < visits; v += 1) {
      time += random.int(40, 90) * DAY;
      if (time > now - 2 * DAY) break;
      mileage += random.int(6000, 11000);
      const company = random.chance(0.85)
        ? homeCompany
        : random.pick(approvedCompanies);
      labels.push(
        buildLabel(random, {
          vehicle,
          company,
          employees,
          createdAt: iso(time),
          mileage,
        }),
      );
    }
  });

  // Etiquetas recentes da loja principal: últimas 24h (botão "Editar") e mês atual.
  const mainVehicles = vehicles.filter((_, i) => i % 3 === 0);
  [2, 5, 9, 14, 20].forEach((hoursAgo, i) => {
    const vehicle = mainVehicles[i];
    const last = labels
      .filter((l) => l.vehicleId === vehicle.id)
      .reduce((max, l) => Math.max(max, l.mileage), vehicle.currentMileage ?? 0);
    labels.push(
      buildLabel(random, {
        vehicle,
        company: companies[0],
        employees,
        createdAt: iso(now - hoursAgo * 60 * 60 * 1000),
        mileage: last + random.int(3000, 9000),
      }),
    );
  });
  [3, 6, 8, 11].forEach((daysAgo, i) => {
    const vehicle = mainVehicles[i + 5];
    const last = labels
      .filter((l) => l.vehicleId === vehicle.id)
      .reduce((max, l) => Math.max(max, l.mileage), vehicle.currentMileage ?? 0);
    labels.push(
      buildLabel(random, {
        vehicle,
        company: companies[0],
        employees,
        createdAt: iso(now - daysAgo * DAY),
        mileage: last + random.int(3000, 9000),
      }),
    );
  });

  // Atualiza km e última avaliação dos carros a partir das etiquetas.
  vehicles.forEach((vehicle) => {
    const last = labels
      .filter((l) => l.vehicleId === vehicle.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    if (last) {
      vehicle.currentMileage = last.mileage;
      vehicle.lastEvaluationDate = last.createdAt;
      vehicle.lastEvaluationMileage = last.mileage;
    }
  });

  labels.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // ---------------- Faturas (cobranças) ----------------
  // A UnionX fecha o mês e envia a fatura: uma por mês fechado desde a adesão,
  // com vencimento no dia 20 do mês seguinte.
  const payments: Payment[] = [];
  const current = new Date(now);
  approvedCompanies.forEach((company, companyIndex) => {
    const amount = companyIndex === 0 ? 199.9 : random.pick([199.9, 249.9, 299.9]);
    const joined = new Date(company.createdAt);
    for (let back = 6; back >= 1; back -= 1) {
      const reference = new Date(current.getFullYear(), current.getMonth() - back, 1, 9);
      const monthEnd = new Date(reference.getFullYear(), reference.getMonth() + 1, 0, 23, 59);
      if (monthEnd.getTime() < joined.getTime()) continue;
      const due = new Date(reference.getFullYear(), reference.getMonth() + 1, 20, 12);
      let status = 2;
      if (due.getTime() > now) status = 1;
      else if (back === 2 && companyIndex % 4 === 1) status = 3;
      else if (back === 2 && companyIndex % 5 === 2) status = 3;

      const paidAt = new Date(due.getTime() - random.int(0, 6) * DAY);
      payments.push({
        id: random.uuid(),
        companyId: company.id,
        companyName: company.tradeName,
        paymentDate: (status === 2 ? paidAt : due).toISOString(),
        dueDate: due.toISOString(),
        paymentMethod: random.pick([1, 1, 2, 3, 5]),
        status,
        amount,
        createdAt: reference.toISOString(),
      });
    }
  });
  payments.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    version: DB_VERSION,
    seededAt: iso(now),
    companies,
    employees,
    customers,
    labels,
    payments,
  };
}

export function buildLabel(
  random: Random,
  params: {
    vehicle: CustomerVehicle;
    company: MockCompany;
    employees: MockEmployee[];
    createdAt: string;
    mileage: number;
  },
): LabelsRecord {
  const { vehicle, company, createdAt, mileage } = params;
  const staff = params.employees.filter(
    (e) => e.companyId === company.id && e.isActive,
  );
  const employee = staff.length ? random.pick(staff) : null;
  const labelId = random.uuid();

  const services = [1, 2];
  if (random.chance(0.35)) services.push(7);
  if (random.chance(0.25)) services.push(9);
  if (random.chance(0.15)) services.push(8);
  if (random.chance(0.12)) services.push(3);
  if (random.chance(0.1)) services.push(6);
  if (random.chance(0.1)) services.push(5);

  const composition = random.pick(COMPOSITIONS).name;
  const compositionId = COMPOSITIONS.find((c) => c.name === composition)!.id;
  const viscosity = random.pick(VISCOSITIES[compositionId]);
  const brand = random.pick(BRANDS_BY_SERVICE[1]);

  return {
    id: labelId,
    vehicleId: vehicle.id,
    employeeId: employee?.id ?? random.uuid(),
    companyId: company.id,
    vehicleLicensePlate: vehicle.licensePlate,
    employeeName: employee?.name ?? company.responsible,
    companyName: company.tradeName ?? "",
    createdAt,
    mileage,
    itemsApplied: services.map((serviceId) =>
      buildItem(random, {
        labelId,
        serviceId,
        createdAt,
        mileage,
        ...(serviceId === 1 ? { composition, viscosity, brand } : {}),
      }),
    ),
  };
}
