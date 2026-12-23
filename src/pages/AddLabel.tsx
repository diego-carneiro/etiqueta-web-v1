import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
  useCompositions,
  usePackageTypes,
  useViscosities,
} from "@/api/hooks/useMaintenanceItems";
import { getNextChangePolicy } from "@/api/services/maintenanceItemsService";
import { Loader2 } from "lucide-react";
import { useAddLabelItems } from "@/api/hooks/useLabels";
import { useEmployees } from "@/api/hooks/useEmployee";
import { getSessionCompanyId, useMyCompany } from "@/api/hooks/useCompanies";
import { NEW_LABEL_SERVICES } from "@/lib/maintenanceServices";
import {
  deactivatedEmployees,
  loggedUser,
  recentSearches,
  storeResponsible,
} from "@/lib/localStore";
import type { NewLabelState } from "@/lib/vehicleNav";
import { carPath } from "@/lib/usePlateSearch";
import { firstName, formatDate, formatKm } from "@/lib/labelInsights";
import BrandLogo from "@/components/BrandLogo";
import {
  BackArrowIcon,
  C,
  CheckIcon,
  MercosulPlate,
  PageTitle,
  chipColors,
  oxanium,
} from "@/components/webloja/ui";

const BRANDS = [
  "Mobil",
  "Lubrax",
  "Shell",
  "Castrol",
  "Ipiranga",
  "Petronas",
  "Motul",
  "Valvoline",
  "Outra marca",
] as const;
const OTHER_BRAND = "Outra marca";
const VISCOSITIES = ["0W-20", "5W-30", "5W-40", "10W-40", "15W-40", "20W-50"];
const TYPES = ["Sintético", "Semissintético", "Mineral"];
const PACKAGES = ["Litro", "Granel"];
const INTERVALS = [5000, 7500, 10000];

/** Compara textos de catálogo ignorando acentos, hífens e maiúsculas. */
const norm = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** Valor escolhido, ou o equivalente no catálogo da API, ou o primeiro. */
const pick = (options: readonly string[], value: string) =>
  options.includes(value)
    ? value
    : (options.find((o) => norm(o) === norm(value)) ?? options[0] ?? value);

/** "5W30" → "5W-30" (só na tela; o valor enviado é o do catálogo). */
const viscosityText = (v: string) => v.replace(/^(\d+W)(\d+)$/i, "$1-$2");

/** Ordena viscosidades pelo número: 0W20, 0W30, 5W30, 10W40... */
const viscosityOrder = (v: string) => {
  const m = /^(\d+)W-?(\d+)/i.exec(v);
  return m ? Number(m[1]) * 1000 + Number(m[2]) : Number.MAX_SAFE_INTEGER;
};
const MONTHS = [6, 12];

const legendStyle: CSSProperties = {
  fontFamily: oxanium,
  fontWeight: 700,
  fontSize: 13,
  letterSpacing: ".24em",
  padding: "0 6px",
};

const fieldsetStyle: CSSProperties = {
  margin: 0,
  border: `1px solid ${C.linha}`,
  borderRadius: 20,
  background: "#FFFFFF",
  padding: "20px 22px 22px",
  minWidth: 0,
};

const labelStyle: CSSProperties = { fontWeight: 700, fontSize: 14 };

const campo: CSSProperties = {
  minHeight: 48,
  borderRadius: 12,
  padding: "0 14px",
  fontSize: 16,
  width: "100%",
};

function ChipGroup<T extends string | number>({
  id,
  label,
  options,
  value,
  onChange,
  render = (v) => String(v),
  display,
  radio = false,
}: {
  id: string;
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  render?: (v: T) => ReactNode;
  display?: boolean;
  radio?: boolean;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span id={id} style={labelStyle}>
        {label}
      </span>
      <div
        role={radio ? "radiogroup" : "group"}
        aria-labelledby={id}
        style={{ display: "flex", flexWrap: "wrap", gap: 8 }}
      >
        {options.map((option) => {
          const selected = option === value;
          return (
            <button
              key={String(option)}
              type="button"
              className="wl-chip"
              role={radio ? "radio" : undefined}
              aria-checked={radio ? selected : undefined}
              aria-pressed={radio ? undefined : selected}
              onClick={() => onChange(option)}
              style={{
                minHeight: 44,
                padding: "0 16px",
                borderRadius: 12,
                fontWeight: 700,
                fontSize: display ? 16 : 15,
                fontFamily: display ? oxanium : undefined,
                letterSpacing: display ? ".04em" : undefined,
                borderWidth: 1.5,
                borderStyle: "solid",
                ...chipColors(selected),
              }}
            >
              {render(option)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Nova etiqueta (Correções V1). Só é aberta pela tela do carro, que envia o
 * carro em `location.state`.
 */
export default function AddLabel() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const state = location.state as NewLabelState | null;

  const { data: company } = useMyCompany();
  const storeName = company?.tradeName || company?.legalName || "Sua loja";
  // Só os itens que a loja presta: a API recusa (400) item fora dessa lista.
  // Enquanto a loja não carrega, mostra todos.
  const offeredServices = useMemo(() => {
    if (!company?.companyProvidedServices) return NEW_LABEL_SERVICES;
    const provided = new Set(
      company.companyProvidedServices
        .filter((s) => s.isActive !== false)
        .map((s) => s.providedServiceId),
    );
    return NEW_LABEL_SERVICES.filter((s) => provided.has(s.id));
  }, [company]);

  // ---------- 1 · Carro ----------
  const kmRef = useRef<HTMLInputElement>(null);
  const [km, setKm] = useState("");
  const [kmError, setKmError] = useState("");
  const [saveError, setSaveError] = useState("");

  const { data: employeesData } = useEmployees({
    params: { companyId: getSessionCompanyId() || undefined },
    paginationHeaders: { page: 1, pageSize: 100 },
  });
  const activeEmployees = useMemo(() => {
    const deactivated = new Set(deactivatedEmployees.list().map((e) => e.id));
    return (employeesData?.data ?? []).filter(
      (e) => e.isActive !== false && !deactivated.has(e.id),
    );
  }, [employeesData]);
  const [employeeId, setEmployeeId] = useState("");
  // Sugere quem está logado; senão, o primeiro da equipe.
  const loggedName = (storeResponsible.get() || loggedUser.get()).toLowerCase();
  const selectedEmployeeId =
    employeeId ||
    activeEmployees.find((e) => e.name.toLowerCase() === loggedName)?.id ||
    activeEmployees[0]?.id ||
    "";
  const selectedEmployee = activeEmployees.find(
    (e) => e.id === selectedEmployeeId,
  );

  // ---------- 2 · Óleo ----------
  const [brand, setBrand] = useState<string>("Mobil");
  const [otherBrand, setOtherBrand] = useState("");
  const [brandError, setBrandError] = useState("");
  const [viscosity, setViscosity] = useState("5W-30");
  const [type, setType] = useState("Sintético");
  const [packageType, setPackageType] = useState("Litro");

  // ---------- 3 · Filtros e itens ----------
  const [selectedIds, setSelectedIds] = useState<number[]>([1, 2]);

  // ---------- 4 · Próxima troca ----------
  const [interval, setIntervalKm] = useState(10000);
  const [months, setMonths] = useState(6);

  const [saved, setSaved] = useState(false);
  const { mutate: addLabelItems, isPending } = useAddLabelItems();

  // ---------- Catálogos da API (GET /maintenanceItems/*) ----------
  // Os chips usam os valores do backend (ex.: "5W30", "Semi-Sintético",
  // "Embalado"); sem resposta da API, ficam as listas fixas da tela.
  const { data: compositionsApi } = useCompositions();
  const typeOptions = compositionsApi?.length
    ? compositionsApi.map((c) => c.name)
    : TYPES;
  const finalType = pick(typeOptions, type);
  const compositionId =
    compositionsApi?.find((c) => c.name === finalType)?.id ?? null;
  const { data: viscositiesApi } = useViscosities(compositionId);
  const viscosityOptions = viscositiesApi?.length
    ? [...viscositiesApi.map((v) => v.name)].sort(
        (a, b) => viscosityOrder(a) - viscosityOrder(b),
      )
    : VISCOSITIES;
  const finalViscosity = pick(viscosityOptions, viscosity);
  const { data: packagesApi } = usePackageTypes();
  const packageOptions = packagesApi?.length
    ? packagesApi.map((p) => p.name)
    : PACKAGES;
  const finalPackage = pick(packageOptions, packageType);

  // Política de troca de cada item (km mínimo/máximo aceito pelo backend).
  const policyMileage = Number(state?.currentMileage) || 0;
  const policyQueries = useQueries({
    queries: NEW_LABEL_SERVICES.map((s) => {
      const params = {
        providedServiceId: s.id,
        currentMileage: policyMileage,
        ...(s.isOil ? { composition: finalType } : {}),
      };
      return {
        queryKey: ["maintenanceItems", "nextChangePolicy", params],
        queryFn: () => getNextChangePolicy(params),
        staleTime: 30 * 60 * 1000,
        enabled: !!state?.vehicleId,
      };
    }),
  });
  /** Intervalo escolhido, respeitando o mínimo/máximo do serviço na API. */
  const intervalFor = (serviceId: number) => {
    const index = NEW_LABEL_SERVICES.findIndex((s) => s.id === serviceId);
    const policy = policyQueries[index]?.data;
    if (!policy) return interval;
    return Math.min(
      Math.max(interval, policy.minNextChangeInKm),
      policy.maxNextChangeInKm,
    );
  };

  if (!state?.vehicleId) {
    // A Nova etiqueta só existe a partir da tela do carro.
    return <Navigate to="/app/customer" replace />;
  }
  if (state.approvalStatus !== undefined && state.approvalStatus !== 1) {
    // Cliente pendente: primeiro "Aprovar cliente" na tela do carro.
    return <Navigate to={carPath(state.licensePlate)} replace />;
  }

  const lastKm =
    state.lastChangeMileage !== null && state.lastChangeMileage !== undefined
      ? Number(state.lastChangeMileage)
      : NaN;
  const referenceKm = Number.isFinite(lastKm)
    ? lastKm
    : Number(state.currentMileage);
  const hasReference = Number.isFinite(referenceKm) && referenceKm > 0;
  const kmValue = km ? Number(km) : 0;

  const validateKm = (value: number) => {
    if (!value) return "Digite o km que aparece no painel do carro.";
    if (hasReference && value < referenceKm) {
      return `O km não pode ser menor que o da última troca (${formatKm(referenceKm)} km). Confira o painel do carro.`;
    }
    return "";
  };

  const nextDate = new Date();
  nextDate.setMonth(nextDate.getMonth() + months);
  const finalBrand = brand === OTHER_BRAND ? otherBrand.trim() : brand;
  const selectedServices = offeredServices.filter((s) =>
    selectedIds.includes(s.id),
  );

  const toggleItem = (id: number) => {
    setSaved(false);
    setSaveError("");
    setSelectedIds((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );
  };

  const handleSave = () => {
    const kmMessage = validateKm(kmValue);
    if (kmMessage) {
      setKmError(kmMessage);
      setSaveError("Não foi possível salvar. Corrija o km do carro.");
      kmRef.current?.scrollIntoView({ block: "center" });
      kmRef.current?.focus();
      return;
    }
    if (brand === OTHER_BRAND && !otherBrand.trim()) {
      setBrandError("Escreva a marca do óleo.");
      setSaveError("Não foi possível salvar. Escreva a marca do óleo.");
      document.getElementById("marca-outra")?.focus();
      return;
    }
    if (selectedServices.length === 0) {
      setSaveError("Não foi possível salvar. Marque pelo menos um item trocado.");
      return;
    }
    if (!selectedEmployeeId) {
      setSaveError("Não foi possível salvar. Escolha quem fez o serviço.");
      return;
    }
    setSaveError("");

    addLabelItems(
      {
        vehicleId: state.vehicleId,
        mileage: kmValue,
        employeeId: selectedEmployeeId,
        itemsApplied: selectedServices.map((s) => ({
          maintenanceType: s.id,
          brand: finalBrand,
          type: s.isOil ? finalPackage : undefined,
          composition: s.isOil ? finalType : undefined,
          viscosity: s.isOil ? finalViscosity : undefined,
          nextChangeInKm: kmValue + intervalFor(s.id),
          nextChangeDate: nextDate.toISOString(),
        })),
      },
      {
        onSuccess: () => {
          setSaved(true);
          recentSearches.markSaved(state.licensePlate);
          queryClient.invalidateQueries({ queryKey: ["vehicleByPlate"] });
          queryClient.invalidateQueries({ queryKey: ["vehicle"] });
          setTimeout(
            () => navigate(carPath(state.licensePlate), { replace: true }),
            900,
          );
        },
      },
    );
  };

  const itemsText = selectedServices.length
    ? selectedServices.map((s) => s.label).join(", ")
    : "Nenhum item marcado";

  return (
    <div className="wl-page">
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <Link
          to={carPath(state.licensePlate)}
          className="wl-link"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            minHeight: 36,
            fontSize: 15,
            alignSelf: "flex-start",
          }}
        >
          <BackArrowIcon />
          {[state.licensePlate, state.vehicleName].filter(Boolean).join(" · ")}
        </Link>
        <PageTitle>Nova etiqueta</PageTitle>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 24,
          alignItems: "flex-start",
        }}
      >
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
          style={{
            flex: "999 1 460px",
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          {/* 1 · CARRO */}
          <fieldset
            style={{
              ...fieldsetStyle,
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
              gap: 16,
            }}
          >
            <legend style={legendStyle}>1 · CARRO</legend>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label htmlFor="km" style={labelStyle}>
                KM no painel agora
              </label>
              <input
                id="km"
                ref={kmRef}
                className="wl-campo"
                inputMode="numeric"
                autoComplete="off"
                placeholder="Ex.: 58.420"
                value={km ? formatKm(Number(km)) : ""}
                aria-invalid={!!kmError}
                aria-describedby="km-dica km-msg"
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 7);
                  setKm(digits);
                  setSaved(false);
                  if (saveError) setSaveError("");
                  if (kmError && !validateKm(Number(digits))) setKmError("");
                }}
                onBlur={() => km && setKmError(validateKm(kmValue))}
                style={{
                  ...campo,
                  fontFamily: oxanium,
                  fontWeight: 700,
                  fontSize: 20,
                  letterSpacing: ".04em",
                }}
              />
              {hasReference && (
                <span id="km-dica" style={{ fontSize: 13, color: C.suave }}>
                  {Number.isFinite(lastKm)
                    ? "Última troca registrada: "
                    : "Último km registrado: "}
                  <strong>{formatKm(referenceKm)} km</strong>
                  {Number.isFinite(lastKm) && state.lastChangeDate
                    ? ` em ${formatDate(state.lastChangeDate)}`
                    : ""}
                  .
                </span>
              )}
              <span id="km-msg" role="alert" className="cad-msg">
                {kmError}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label htmlFor="func" style={labelStyle}>
                Quem fez o serviço
              </label>
              <select
                id="func"
                className="wl-campo"
                style={campo}
                value={selectedEmployeeId}
                onChange={(e) => {
                  setEmployeeId(e.target.value);
                  setSaved(false);
                }}
              >
                {activeEmployees.length === 0 && (
                  <option value="">Carregando equipe...</option>
                )}
                {activeEmployees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>

          {/* 2 · ÓLEO */}
          <fieldset
            style={{
              ...fieldsetStyle,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <legend style={legendStyle}>2 · ÓLEO</legend>
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
                gap: 16,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label htmlFor="marca" style={labelStyle}>
                  Marca
                </label>
                <select
                  id="marca"
                  className="wl-campo"
                  style={campo}
                  value={brand}
                  onChange={(e) => {
                    setBrand(e.target.value);
                    setBrandError("");
                    setSaved(false);
                    if (e.target.value === OTHER_BRAND) {
                      setTimeout(
                        () => document.getElementById("marca-outra")?.focus(),
                        0,
                      );
                    }
                  }}
                >
                  {BRANDS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <span className="cad-dica">
                  Escolha na lista. Não achou? Escolha “Outra marca” e escreva.
                </span>
                {brand === OTHER_BRAND && (
                  <>
                    <label
                      htmlFor="marca-outra"
                      style={{ ...labelStyle, marginTop: 6 }}
                    >
                      Qual marca?
                    </label>
                    <input
                      id="marca-outra"
                      className="wl-campo"
                      style={campo}
                      placeholder="Escreva a marca do óleo"
                      value={otherBrand}
                      maxLength={100}
                      aria-invalid={!!brandError}
                      onChange={(e) => {
                        setOtherBrand(e.target.value);
                        if (brandError) setBrandError("");
                        if (saveError) setSaveError("");
                      }}
                    />
                    <span className="cad-msg">{brandError}</span>
                  </>
                )}
              </div>
            </div>
            <ChipGroup
              id="visc-l"
              label="Viscosidade"
              options={viscosityOptions}
              value={finalViscosity}
              render={viscosityText}
              onChange={(v) => {
                setViscosity(v);
                setSaved(false);
              }}
              display
            />
            <ChipGroup
              id="tipo-l"
              label="Tipo"
              options={typeOptions}
              value={finalType}
              onChange={(v) => {
                setType(v);
                setSaved(false);
              }}
            />
            <ChipGroup
              id="emb-l"
              label="Embalagem"
              options={packageOptions}
              value={finalPackage}
              onChange={(v) => {
                setPackageType(v);
                setSaved(false);
              }}
              radio
            />
          </fieldset>

          {/* 3 · FILTROS E ITENS */}
          <fieldset
            style={{
              ...fieldsetStyle,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <legend style={legendStyle}>3 · FILTROS E ITENS</legend>
            {offeredServices.length === 0 && (
              <p style={{ margin: 0, color: C.suave, fontSize: 15 }}>
                Sua loja não tem itens de troca cadastrados. Fale com o suporte
                da UnionX.
              </p>
            )}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {offeredServices.map((s) => {
                const on = selectedIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className="wl-chip"
                    aria-pressed={on}
                    onClick={() => toggleItem(s.id)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      minHeight: 44,
                      padding: "0 16px",
                      borderRadius: 12,
                      fontWeight: 700,
                      fontSize: 15,
                      borderWidth: 1.5,
                      borderStyle: "solid",
                      ...(on
                        ? {
                            borderColor: C.azul,
                            background: C.gelo,
                            color: C.azulEscuro,
                          }
                        : {
                            borderColor: "#C9D4E6",
                            background: "#FFFFFF",
                            color: C.preto,
                          }),
                    }}
                  >
                    <span
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 5,
                        display: "grid",
                        placeItems: "center",
                        border: `1.5px solid ${on ? C.azul : "#9AA6BF"}`,
                        background: on ? C.azul : "#FFFFFF",
                        color: "#FFFFFF",
                      }}
                    >
                      <CheckIcon size={12} strokeWidth={3.4} />
                    </span>
                    {s.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 4 · PRÓXIMA TROCA */}
          <fieldset
            style={{
              ...fieldsetStyle,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <legend style={legendStyle}>4 · PRÓXIMA TROCA</legend>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
              <ChipGroup
                id="int-l"
                label="Daqui a"
                options={INTERVALS}
                value={interval}
                onChange={(v) => {
                  setIntervalKm(v);
                  setSaved(false);
                }}
                render={(v) => `${formatKm(v)} km`}
              />
              <ChipGroup
                id="mes-l"
                label="ou em"
                options={MONTHS}
                value={months}
                onChange={(v) => {
                  setMonths(v);
                  setSaved(false);
                }}
                render={(v) => `${v} meses`}
              />
            </div>
          </fieldset>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 16,
            }}
          >
            <button
              type="submit"
              className="wl-btn-pri"
              disabled={isPending || saved}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                minHeight: 54,
                padding: "0 28px",
                border: 0,
                borderRadius: 999,
                background: C.azul,
                color: "#FFFFFF",
                fontWeight: 700,
                fontSize: 16,
              }}
            >
              {isPending ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <CheckIcon size={18} strokeWidth={2.6} />
              )}
              {isPending ? "Salvando..." : "Salvar etiqueta"}
            </button>
            <span style={{ fontSize: 14, color: C.suave }}>
              Você pode corrigir por 24 horas. Depois disso, o registro fecha.
            </span>
            {saveError && (
              <span role="alert" className="cad-msg" style={{ flexBasis: "100%" }}>
                {saveError}
              </span>
            )}
          </div>
        </form>

        <aside
          aria-label="Prévia da etiqueta"
          style={{
            flex: "1 1 320px",
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <span style={{ ...legendStyle, padding: 0, color: C.suave }}>
            O MOTORISTA VAI VER ASSIM
          </span>
          <div
            style={{
              background: "#FFFFFF",
              border: `1px solid ${C.linha}`,
              borderRadius: 22,
              padding: 22,
              display: "flex",
              flexDirection: "column",
              gap: 16,
              boxShadow: "0 24px 50px -30px rgba(18,28,250,.45)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <BrandLogo className="h-[34px] w-auto text-brand" />
              <MercosulPlate plate={state.licensePlate} size="sm" />
            </div>
            <dl
              style={{
                margin: 0,
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                borderTop: `1px solid ${C.linhaFina}`,
              }}
            >
              <PreviewCell label="Óleo">
                {viscosityText(finalViscosity)} {finalType.toLowerCase()}
              </PreviewCell>
              <PreviewCell label="Km na troca" right>
                {km ? formatKm(kmValue) : "—"} km
              </PreviewCell>
              <PreviewCell label="Próxima troca">
                {km ? formatKm(kmValue + intervalFor(1)) : "—"} km
              </PreviewCell>
              <PreviewCell label="ou até" right>
                {nextDate.toLocaleDateString("pt-BR")}
              </PreviewCell>
            </dl>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 12, color: C.suave }}>
                Itens trocados
              </span>
              <span style={{ fontWeight: 700, fontSize: 15 }}>{itemsText}</span>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                paddingTop: 12,
                borderTop: `1px solid ${C.linhaFina}`,
              }}
            >
              <span style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>{storeName}</span>
                <span style={{ fontSize: 13, color: C.suave }}>
                  {new Date().toLocaleDateString("pt-BR")}
                  {selectedEmployee
                    ? ` · ${firstName(selectedEmployee.name)}`
                    : ""}
                </span>
              </span>
              {saved ? (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    fontWeight: 700,
                    fontSize: 14,
                    padding: "7px 12px",
                    borderRadius: 999,
                    background: C.preto,
                    color: C.verde,
                  }}
                >
                  <CheckIcon />
                  Registrado
                </span>
              ) : (
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 14,
                    padding: "7px 12px",
                    borderRadius: 999,
                    background: C.gelo,
                    color: C.azulEscuro,
                  }}
                >
                  Rascunho
                </span>
              )}
            </div>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: C.suave, lineHeight: 1.5 }}>
            A etiqueta aparece no app do motorista assim que você salva, com o
            nome da loja e de quem fez o serviço.
          </p>
        </aside>
      </div>
    </div>
  );
}

function PreviewCell({
  label,
  children,
  right = false,
}: {
  label: string;
  children: ReactNode;
  right?: boolean;
}) {
  return (
    <div
      style={{
        padding: right ? "12px 0 12px 14px" : "12px 0",
        borderBottom: `1px solid ${C.linhaFina}`,
        borderLeft: right ? `1px solid ${C.linhaFina}` : undefined,
      }}
    >
      <dt style={{ fontSize: 12, color: C.suave }}>{label}</dt>
      <dd
        style={{
          margin: "2px 0 0",
          fontWeight: 700,
          fontSize: 15,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {children}
      </dd>
    </div>
  );
}
