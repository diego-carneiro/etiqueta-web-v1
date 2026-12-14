import { useEffect, useMemo, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import ErrorState from "@/components/ErrorState";
import { useMyCompany, useUpdateMyCompany } from "@/api/hooks/useCompanies";
import type { CompanyDetails } from "@/api/services/companiesService";
import { MAINTENANCE_SERVICES } from "@/lib/maintenanceServices";
import { feedback } from "@/lib/feedback";
import { storeResponsible } from "@/lib/localStore";

// Mesmas opções do Cadastro (SignUpPage).
const BRAZILIAN_STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE",
  "TO",
];

// `dayOfWeek` segue o enum DayOfWeek do backend (.NET): 0 = domingo ... 6 = sábado.
const WEEK_DAYS = [
  { day: "Segunda-feira", dayOfWeek: 1, start: "08:00", end: "18:00" },
  { day: "Terça-feira", dayOfWeek: 2, start: "08:00", end: "18:00" },
  { day: "Quarta-feira", dayOfWeek: 3, start: "08:00", end: "18:00" },
  { day: "Quinta-feira", dayOfWeek: 4, start: "08:00", end: "18:00" },
  { day: "Sexta-feira", dayOfWeek: 5, start: "08:00", end: "18:00" },
  { day: "Sábado", dayOfWeek: 6, start: "08:00", end: "15:00" },
  { day: "Domingo", dayOfWeek: 0, start: "08:00", end: "15:00" },
];

const TIME_SLOTS = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2).toString().padStart(2, "0");
  return `${h}:${i % 2 ? "30" : "00"}`;
});

type Schedule = {
  day: string;
  dayOfWeek: number;
  active: boolean;
  start: string;
  end: string;
};

type ProfileForm = {
  tradeName: string;
  legalName: string;
  responsible: string;
  whatsapp: string;
  email: string;
  postalCode: string;
  street: string;
  number: string;
  additionalInfo: string;
  neighborhood: string;
  city: string;
  state: string;
  socialMedia: string;
  websiteUrl: string;
  services: number[];
  schedules: Schedule[];
};

type TextField = Exclude<keyof ProfileForm, "services" | "schedules">;

const REQUIRED_FIELDS: TextField[] = [
  "tradeName",
  "legalName",
  "responsible",
  "whatsapp",
  "email",
  "postalCode",
  "street",
  "number",
  "neighborhood",
  "city",
  "state",
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const formatCnpj = (taxId: string | null) => {
  const d = (taxId ?? "").replace(/\D/g, "");
  if (d.length !== 14) return taxId ?? "";
  return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
};

const formatPhone = (digits: string) => {
  const d = digits.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10)
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

/** Converte os dados da API no formulário da tela. */
function toForm(company: CompanyDetails): ProfileForm {
  const phone = company.phoneNumbers?.[0];
  const phoneDigits = phone
    ? phone.nationalNumber
      ? String(phone.nationalNumber)
      : (phone.phoneNumber ?? "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "")
    : "";

  const hours = company.openingHours ?? [];
  const activeServices = (company.companyProvidedServices ?? [])
    .filter((s) => s.isActive !== false)
    .map((s) => s.providedServiceId);

  return {
    tradeName: company.tradeName ?? "",
    legalName: company.legalName ?? company.businessName ?? "",
    // Sem campo na API: guardado no navegador (ver src/lib/localStore.ts).
    responsible: storeResponsible.get(),
    whatsapp: formatPhone(phoneDigits),
    email: company.email ?? "",
    postalCode: company.address?.postalCode ?? "",
    street: company.address?.street ?? "",
    number: company.address?.number ? String(company.address.number) : "",
    additionalInfo: company.address?.additionalInfo ?? "",
    neighborhood: company.address?.neighborhood ?? "",
    city: company.address?.city ?? "",
    state: company.address?.state ?? "",
    socialMedia: company.socialMedia ?? "",
    websiteUrl: company.websiteUrl ?? "",
    services: activeServices,
    schedules: WEEK_DAYS.map((d) => {
      const h = hours.find(
        (oh) => Number(oh.day) === d.dayOfWeek && oh.isActive !== false,
      );
      return {
        ...d,
        active: !!h,
        start: h?.start?.slice(0, 5) ?? d.start,
        end: h?.end?.slice(0, 5) ?? d.end,
      };
    }),
  };
}

const LABELS: Record<TextField, string> = {
  tradeName: "Nome da loja (fantasia)",
  legalName: "Razão social",
  responsible: "Responsável",
  whatsapp: "WhatsApp",
  email: "E-mail",
  postalCode: "CEP",
  street: "Rua",
  number: "Número",
  additionalInfo: "Complemento",
  neighborhood: "Bairro",
  city: "Cidade",
  state: "Estado (UF)",
  socialMedia: "Redes sociais",
  websiteUrl: "Site da loja",
};

export default function StoreProfilePage() {
  const { data: company, isLoading, isError, error, refetch, isRefetching } =
    useMyCompany();
  const updateCompany = useUpdateMyCompany();

  const initialForm = useMemo(
    () => (company ? toForm(company) : null),
    [company],
  );
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [errors, setErrors] = useState<Partial<Record<TextField, string>>>({});

  useEffect(() => {
    if (initialForm) setForm(initialForm);
  }, [initialForm]);

  const isDirty =
    !!form &&
    !!initialForm &&
    JSON.stringify(form) !== JSON.stringify(initialForm);

  if (isLoading || (!form && !isError)) {
    return (
      <div className="flex items-center justify-center min-h-full px-6">
        <p className="text-gray-500 text-lg">Carregando dados da loja...</p>
      </div>
    );
  }

  if (isError || !form || !company) {
    return (
      <div className="flex items-center justify-center min-h-full px-6">
        <ErrorState
          error={error}
          title="Não foi possível carregar os dados da loja"
          onRetry={refetch}
          isRetrying={isRefetching}
        />
      </div>
    );
  }

  const setField = (field: TextField, value: string) => {
    setForm((prev) => (prev ? { ...prev, [field]: value } : prev));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const toggleService = (id: number) =>
    setForm((prev) =>
      prev
        ? {
            ...prev,
            services: prev.services.includes(id)
              ? prev.services.filter((s) => s !== id)
              : [...prev.services, id],
          }
        : prev,
    );

  const updateSchedule = (index: number, patch: Partial<Schedule>) =>
    setForm((prev) =>
      prev
        ? {
            ...prev,
            schedules: prev.schedules.map((s, i) =>
              i === index ? { ...s, ...patch } : s,
            ),
          }
        : prev,
    );

  const handleDiscard = () => {
    if (initialForm) setForm(initialForm);
    setErrors({});
  };

  const handleSave = () => {
    const nextErrors: Partial<Record<TextField, string>> = {};
    REQUIRED_FIELDS.forEach((field) => {
      if (!form[field].trim()) nextErrors[field] = "Campo obrigatório.";
    });
    if (form.email.trim() && !EMAIL_REGEX.test(form.email.trim())) {
      nextErrors.email = "Digite um e-mail válido.";
    }
    const phoneDigits = form.whatsapp.replace(/\D/g, "");
    if (phoneDigits && (phoneDigits.length < 10 || phoneDigits.length > 11)) {
      nextErrors.whatsapp = "Digite o WhatsApp com DDD.";
    }
    if (form.number.trim() && !/^\d+$/.test(form.number.trim())) {
      nextErrors.number = "Use só números.";
    }
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      feedback.error({
        title: "Campos obrigatórios",
        message:
          "Confira os campos destacados em vermelho antes de salvar as alterações.",
      });
      return;
    }

    if (form.services.length === 0) {
      feedback.error({
        title: "Nenhum serviço selecionado",
        message: "Selecione pelo menos um serviço prestado.",
      });
      return;
    }

    if (!form.schedules.some((s) => s.active)) {
      feedback.error({
        title: "Nenhum horário definido",
        message:
          "Ative e defina o horário de funcionamento de pelo menos um dia da semana.",
      });
      return;
    }

    // Os demais telefones já cadastrados são mantidos (a API substitui a lista).
    const otherPhones = (company.phoneNumbers ?? []).slice(1).map((p) => ({
      countryCode: p.countryCode,
      nationalNumber: p.nationalNumber,
      extension: p.extension,
      phoneNumber: p.phoneNumber,
    }));

    // Responsável: sem campo na API, salvo no navegador.
    storeResponsible.set(form.responsible.trim());

    // O CNPJ (taxId) nunca é enviado: só a UnionX altera.
    updateCompany.mutate({
      tradeName: form.tradeName.trim(),
      businessName: form.legalName.trim(),
      legalName: form.legalName.trim(),
      email: form.email.trim(),
      socialMedia: form.socialMedia.trim(),
      websiteUrl: form.websiteUrl.trim(),
      address: {
        postalCode: form.postalCode.trim(),
        street: form.street.trim(),
        number: Number(form.number),
        additionalInfo: form.additionalInfo.trim(),
        neighborhood: form.neighborhood.trim(),
        city: form.city.trim(),
        state: form.state,
      },
      phoneNumbers: [
        {
          countryCode: 55,
          nationalNumber: Number(phoneDigits),
          extension: 0,
          phoneNumber: formatPhone(phoneDigits),
        },
        ...otherPhones,
      ],
      providedServiceIds: [...form.services].sort((a, b) => a - b),
      openingHours: form.schedules
        .filter((s) => s.active)
        .map((s) => ({
          day: s.dayOfWeek,
          start: s.start,
          end: s.end,
          isActive: true,
        })),
    });
  };

  const inputClass = (field: TextField) =>
    `mt-1 bg-white ${errors[field] ? "border-red-500 focus-visible:ring-red-500/40" : ""}`;

  const field = (
    key: TextField,
    options: {
      placeholder?: string;
      maxLength?: number;
      optional?: boolean;
      hint?: string;
      type?: string;
      onChange?: (value: string) => string;
    } = {},
  ) => (
    <div>
      <Label htmlFor={`profile-${key}`} className="text-xs text-gray-700">
        {LABELS[key]}
        {options.optional ? (
          <span className="font-normal text-gray-400"> (opcional)</span>
        ) : (
          REQUIRED_FIELDS.includes(key) && <span className="text-red-600">*</span>
        )}
      </Label>
      <Input
        id={`profile-${key}`}
        type={options.type ?? "text"}
        value={form[key]}
        placeholder={options.placeholder}
        maxLength={options.maxLength}
        aria-invalid={!!errors[key]}
        onChange={(e) =>
          setField(
            key,
            options.onChange ? options.onChange(e.target.value) : e.target.value,
          )
        }
        className={inputClass(key)}
      />
      {options.hint && (
        <p className="mt-1 text-xs text-gray-500">{options.hint}</p>
      )}
      {errors[key] && (
        <p className="mt-1 text-xs font-semibold text-red-600">{errors[key]}</p>
      )}
    </div>
  );

  const sectionTitle = (title: string) => (
    <h2 className="font-display text-sm font-bold text-brand-black mb-3">
      {title}
    </h2>
  );

  return (
    <div className="min-h-full p-8">
      <div className="max-w-3xl">
        <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-brand">
          Loja Fundadora
        </p>
        <h1 className="font-display text-2xl font-extrabold uppercase text-brand-black">
          Perfil da loja
        </h1>
        <p className="text-sm text-gray-500">
          Veja e edite os dados da loja. O motorista vê nome, endereço, serviços
          e horários.
        </p>

        <div className="mt-6 space-y-4">
          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="px-5 py-4">
              {sectionTitle("Dados da empresa")}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <Label htmlFor="profile-cnpj" className="text-xs text-gray-700">
                    CNPJ
                  </Label>
                  <div className="relative mt-1">
                    <Input
                      id="profile-cnpj"
                      value={formatCnpj(company.taxId)}
                      readOnly
                      disabled
                      aria-describedby="profile-cnpj-hint"
                      className="border-dashed bg-gray-100 pr-9 disabled:opacity-100 text-gray-500"
                    />
                    <Lock
                      size={16}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                      aria-hidden
                    />
                  </div>
                  <p id="profile-cnpj-hint" className="mt-1 text-xs text-gray-500">
                    Travado. Só a UnionX altera o CNPJ.
                  </p>
                </div>
                {field("tradeName", { maxLength: 200 })}
                <div className="md:col-span-2">
                  {field("legalName", { maxLength: 200 })}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="px-5 py-4">
              {sectionTitle("Contato")}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="md:col-span-2">
                  {field("responsible", { maxLength: 200 })}
                </div>
                {field("whatsapp", {
                  placeholder: "(11) 98765-4321",
                  maxLength: 16,
                  onChange: formatPhone,
                })}
                {field("email", {
                  type: "email",
                  maxLength: 254,
                  hint: "É o e-mail de acesso da Web Loja.",
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="px-5 py-4">
              {sectionTitle("Endereço")}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {field("postalCode", { placeholder: "00000-000", maxLength: 10 })}
                {field("street", { maxLength: 200 })}
                {field("number", { maxLength: 9 })}
                {field("additionalInfo", { optional: true, maxLength: 500 })}
                {field("neighborhood", { maxLength: 200 })}
                {field("city", { maxLength: 100 })}
                <div>
                  <Label htmlFor="profile-state" className="text-xs text-gray-700">
                    {LABELS.state}
                    <span className="text-red-600">*</span>
                  </Label>
                  <select
                    id="profile-state"
                    value={form.state}
                    onChange={(e) => setField("state", e.target.value)}
                    className={`mt-1 h-9 w-full rounded-md border bg-white px-3 text-sm ${
                      errors.state ? "border-red-500" : "border-input"
                    }`}
                  >
                    <option value="">Selecione</option>
                    {BRAZILIAN_STATES.map((uf) => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </select>
                  {errors.state && (
                    <p className="mt-1 text-xs font-semibold text-red-600">
                      {errors.state}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="px-5 py-4">
              {sectionTitle("Presença digital (opcional)")}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {field("socialMedia", { placeholder: "@loja", maxLength: 500 })}
                {field("websiteUrl", {
                  placeholder: "www.loja.com.br",
                  maxLength: 500,
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="px-5 py-4">
              {sectionTitle("Serviços")}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                {MAINTENANCE_SERVICES.map((service) => {
                  const selected = form.services.includes(service.id);
                  return (
                    <button
                      key={service.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleService(service.id)}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                        selected
                          ? "border-brand bg-brand-light text-brand-black"
                          : "border-gray-300 bg-white text-gray-600"
                      }`}
                    >
                      <span>{service.label}</span>
                      <span
                        className={`relative ml-2 h-5 w-9 shrink-0 rounded-full transition-colors ${
                          selected ? "bg-brand" : "bg-gray-300"
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                            selected ? "translate-x-4" : ""
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="border border-gray-200 shadow-sm">
            <CardContent className="px-5 py-4">
              {sectionTitle("Dias e horários")}
              <div className="space-y-2">
                {form.schedules.map((schedule, index) => (
                  <div
                    key={schedule.dayOfWeek}
                    className="flex flex-wrap items-center gap-4 rounded-lg border border-gray-200 bg-white px-4 py-2"
                  >
                    <button
                      type="button"
                      aria-pressed={schedule.active}
                      onClick={() =>
                        updateSchedule(index, { active: !schedule.active })
                      }
                      className="flex min-w-[150px] items-center gap-3"
                    >
                      <span
                        className={`relative h-5 w-9 rounded-full transition-colors ${
                          schedule.active ? "bg-brand" : "bg-gray-300"
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                            schedule.active ? "translate-x-4" : ""
                          }`}
                        />
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          schedule.active ? "text-gray-700" : "text-gray-400"
                        }`}
                      >
                        {schedule.day}
                      </span>
                    </button>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Abre ${schedule.day}`}
                        value={schedule.start}
                        disabled={!schedule.active}
                        onChange={(e) =>
                          updateSchedule(index, { start: e.target.value })
                        }
                        className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm disabled:bg-gray-100 disabled:text-gray-400"
                      >
                        {TIME_SLOTS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <span className="text-sm text-gray-500">às</span>
                      <select
                        aria-label={`Fecha ${schedule.day}`}
                        value={schedule.end}
                        disabled={!schedule.active}
                        onChange={(e) =>
                          updateSchedule(index, { end: e.target.value })
                        }
                        className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm disabled:bg-gray-100 disabled:text-gray-400"
                      >
                        {TIME_SLOTS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleDiscard}
            disabled={!isDirty || updateCompany.isPending}
            className="rounded-full"
          >
            Descartar mudanças
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={updateCompany.isPending}
            className="rounded-full bg-brand text-white hover:bg-brand-hover"
          >
            {updateCompany.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              "Salvar alterações"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
