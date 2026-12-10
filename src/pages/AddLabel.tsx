import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Save } from "lucide-react";
import { useAddLabelItems } from "@/api/hooks/useLabels";
import {
  useCompositions,
  useNextChangePolicy,
  useViscosities,
} from "@/api/hooks/useMaintenanceItems";
import {
  NEW_LABEL_SERVICES,
  findMaintenanceService,
} from "@/lib/maintenanceServices";
import { feedback } from "@/lib/feedback";

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm";

const formatKm = (value: number) => value.toLocaleString("pt-BR");

/** Embalagem do produto: só uma opção fica marcada (Litro vem marcado). */
const PACKAGE_OPTIONS = ["Litro", "Granel"] as const;
type PackageOption = (typeof PACKAGE_OPTIONS)[number];

const toNumberOrNaN = (value: unknown) =>
  value === null || value === undefined || value === ""
    ? NaN
    : Number(value);

export default function AddLabel() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    vehicleId,
    currentMileage: rawMileage,
    lastChangeMileage: rawLastChangeMileage,
    lastChangeDate,
    licensePlate,
    vehicleName,
  } = location.state || {};

  // Km da última troca registrada (etiqueta mais recente). Sem etiquetas,
  // vale o último km registrado no cadastro do carro.
  const lastLabelMileage = toNumberOrNaN(rawLastChangeMileage);
  const vehicleMileage = toNumberOrNaN(rawMileage);
  const referenceMileage = Number.isFinite(lastLabelMileage)
    ? lastLabelMileage
    : vehicleMileage;
  const hasReference = Number.isFinite(referenceMileage);
  const lastChangeDateLabel =
    Number.isFinite(lastLabelMileage) && lastChangeDate
      ? new Date(lastChangeDate).toLocaleDateString("pt-BR")
      : null;

  // "KM no painel agora": digitado pelo funcionário.
  const kmInputRef = useRef<HTMLInputElement>(null);
  const [kmInput, setKmInput] = useState("");
  const [kmError, setKmError] = useState("");
  const currentMileage = kmInput ? Number(kmInput) : NaN;
  const hasMileage = Number.isFinite(currentMileage) && currentMileage > 0;

  const kmBelowLastChangeMessage = hasReference
    ? `O km não pode ser menor que o da última troca (${formatKm(referenceMileage)} km). Confira o painel do carro.`
    : "";

  /** Valida o km digitado; devolve a mensagem de erro ou "" se estiver ok. */
  const validateKm = (value: string): string => {
    if (!value) return "Digite o km que aparece no painel do carro.";
    if (hasReference && Number(value) < referenceMileage) {
      return kmBelowLastChangeMessage;
    }
    return "";
  };

  // Itens trocados (vários podem ser marcados).
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [packageType, setPackageType] = useState<PackageOption>("Litro");
  const [brand, setBrand] = useState("");
  const [compositionId, setCompositionId] = useState<number | null>(null);
  const [viscosity, setViscosity] = useState("");
  const [specification, setSpecification] = useState("");
  const [nextChangeInKm, setNextChangeInKm] = useState("");
  const [kmEditedByUser, setKmEditedByUser] = useState(false);

  const isOil = selectedIds.some((id) => findMaintenanceService(id)?.isOil);
  // A sugestão de próxima troca segue o item principal (óleo do motor, se marcado).
  const serviceId: number | null = selectedIds.includes(1)
    ? 1
    : (selectedIds[0] ?? null);

  const { data: compositions = [] } = useCompositions();
  const { data: viscosities = [] } = useViscosities(
    isOil ? compositionId : null,
  );
  const compositionName = isOil
    ? compositions.find((c) => c.id === compositionId)?.name
    : undefined;

  const policyParams = useMemo(
    () =>
      serviceId !== null && hasMileage && !kmError
        ? {
            providedServiceId: serviceId,
            currentMileage: Math.trunc(currentMileage),
            composition: compositionName,
          }
        : null,
    [serviceId, hasMileage, kmError, currentMileage, compositionName],
  );
  const { data: policy } = useNextChangePolicy(policyParams);

  // Sugere o km da próxima troca (absoluto) enquanto o funcionário não editar.
  useEffect(() => {
    if (policy && !kmEditedByUser) {
      setNextChangeInKm(String(policy.suggestedAbsoluteNextChangeInKm));
    }
  }, [policy, kmEditedByUser]);

  const { mutate: addLabelItems, isPending: loading } = useAddLabelItems();

  const toggleItem = (id: number) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((s) => s !== id)
      : [...selectedIds, id];
    setSelectedIds(next);
    if (!next.some((s) => findMaintenanceService(s)?.isOil)) {
      setCompositionId(null);
      setViscosity("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleId) {
      feedback.error({
        title: "Veículo não encontrado",
        message:
          "Não identificamos o carro desta etiqueta. Volte e abra o carro novamente pelo Buscar placa.",
      });
      return;
    }

    const kmValidation = validateKm(kmInput);
    if (kmValidation || !hasMileage) {
      setKmError(kmValidation || "Digite o km que aparece no painel do carro.");
      // Ao salvar com erro, o cursor volta para o km.
      kmInputRef.current?.focus();
      return;
    }

    if (selectedIds.length === 0) {
      feedback.error({
        title: "Nenhum item marcado",
        message: "Marque os itens trocados neste serviço.",
      });
      return;
    }

    if (!brand.trim()) {
      feedback.error({
        title: "Marca não informada",
        message: "Informe a marca do produto aplicado.",
      });
      return;
    }

    const nextKm = Number(nextChangeInKm);
    if (
      !nextChangeInKm ||
      !Number.isInteger(nextKm) ||
      nextKm <= currentMileage
    ) {
      feedback.error({
        title: "KM da próxima troca inválido",
        message: `Informe a quilometragem do hodômetro em que a próxima troca deve ocorrer. Ela precisa ser maior que o KM atual (${formatKm(currentMileage)}).`,
      });
      return;
    }

    // Sucesso e erro são comunicados pelo feedback global (ver useLabels).
    addLabelItems(
      {
        vehicleId,
        mileage: Math.trunc(currentMileage),
        // Mesma ordem da lista da tela.
        itemsApplied: NEW_LABEL_SERVICES.filter((s) =>
          selectedIds.includes(s.id),
        ).map((s) => ({
          maintenanceType: s.id,
          brand: brand.trim(),
          // Embalagem, composição e viscosidade valem para os itens de óleo.
          type: s.isOil ? packageType : undefined,
          composition: s.isOil ? compositionName : undefined,
          viscosity: s.isOil && viscosity ? viscosity : undefined,
          specification: specification.trim() || undefined,
          nextChangeInKm: nextKm,
        })),
      },
      { onSuccess: () => navigate(-1) },
    );
  };

  return (
    <div className="min-h-screen w-full bg-brand-light flex items-center justify-center p-4">
      <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-lg p-6">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="absolute top-4 right-4 flex items-center gap-2"
        >
          <ArrowLeft size={18} />
          Voltar
        </Button>

        <Card className="w-full shadow-none border-none bg-white">
          <CardContent className="p-2 space-y-6">
            <div>
              {licensePlate && (
                <p className="text-sm font-semibold text-brand">
                  {[licensePlate, vehicleName].filter(Boolean).join(" · ")}
                </p>
              )}
              <h1 className="font-display text-2xl font-extrabold uppercase text-brand-black">
                Nova etiqueta
              </h1>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="currentKm"
                  className="block text-sm font-medium text-gray-700"
                >
                  KM no painel agora
                </label>
                <Input
                  id="currentKm"
                  ref={kmInputRef}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Ex.: 58.420"
                  aria-invalid={!!kmError}
                  value={kmInput ? formatKm(Number(kmInput)) : ""}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "").slice(0, 7);
                    setKmInput(digits);
                    // Km menor que a última troca: avisa na hora.
                    setKmError(digits ? validateKm(digits) : "");
                  }}
                  className={
                    kmError
                      ? "border-red-500 focus-visible:ring-red-500/40"
                      : undefined
                  }
                />
                {hasReference && (
                  <p className="mt-1 text-xs text-gray-500">
                    {Number.isFinite(lastLabelMileage)
                      ? "Última troca registrada: "
                      : "Último km registrado: "}
                    <strong>{formatKm(referenceMileage)} km</strong>
                    {lastChangeDateLabel ? ` em ${lastChangeDateLabel}` : ""}.
                  </p>
                )}
                {kmError && (
                  <p className="mt-1 text-sm font-semibold text-red-600">
                    ! {kmError}
                  </p>
                )}
              </div>

              <fieldset>
                <legend className="block text-sm font-medium text-gray-700">
                  Itens trocados
                </legend>
                <div className="mt-1 flex flex-wrap gap-2">
                  {NEW_LABEL_SERVICES.map((s) => {
                    const checked = selectedIds.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                          checked
                            ? "border-brand bg-brand-light font-semibold text-brand"
                            : "border-gray-300 bg-white text-gray-700 hover:bg-brand-light/60"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem(s.id)}
                          className="h-4 w-4 accent-brand"
                        />
                        {s.label}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <span
                  id="packageType"
                  className="block text-sm font-medium text-gray-700"
                >
                  Embalagem
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby="packageType"
                  className="mt-1 flex gap-2"
                >
                  {PACKAGE_OPTIONS.map((option) => {
                    const selected = packageType === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setPackageType(option)}
                        className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
                          selected
                            ? "border-brand bg-brand text-white"
                            : "border-gray-300 bg-white text-gray-700 hover:bg-brand-light"
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="brand"
                  className="block text-sm font-medium text-gray-700"
                >
                  Marca
                </label>
                <Input
                  id="brand"
                  type="text"
                  maxLength={100}
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  required
                />
              </div>

              {isOil && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="composition"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Composição
                    </label>
                    <select
                      id="composition"
                      value={compositionId ?? ""}
                      onChange={(e) => {
                        setCompositionId(
                          e.target.value ? Number(e.target.value) : null,
                        );
                        setViscosity("");
                      }}
                      className={selectClass}
                    >
                      <option value="">Não informada</option>
                      {compositions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="viscosity"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Viscosidade
                    </label>
                    <select
                      id="viscosity"
                      value={viscosity}
                      onChange={(e) => setViscosity(e.target.value)}
                      className={selectClass}
                      disabled={compositionId === null}
                    >
                      <option value="">
                        {compositionId === null
                          ? "Selecione a composição primeiro"
                          : "Não informada"}
                      </option>
                      {viscosities.map((v) => (
                        <option key={v.id} value={v.name}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="specification"
                  className="block text-sm font-medium text-gray-700"
                >
                  Especificação
                </label>
                <Input
                  id="specification"
                  type="text"
                  maxLength={100}
                  value={specification}
                  onChange={(e) => setSpecification(e.target.value)}
                />
              </div>

              <div>
                <label
                  htmlFor="nextChangeInKm"
                  className="block text-sm font-medium text-gray-700"
                >
                  Próxima troca (KM do hodômetro)
                </label>
                <Input
                  id="nextChangeInKm"
                  type="number"
                  inputMode="numeric"
                  min={hasMileage ? Math.trunc(currentMileage) + 1 : undefined}
                  step={1}
                  value={nextChangeInKm}
                  onChange={(e) => {
                    setKmEditedByUser(true);
                    setNextChangeInKm(e.target.value);
                  }}
                  required
                />
                <p className="mt-1 text-xs text-gray-500">
                  Informe a quilometragem total em que o veículo deve voltar,
                  não o intervalo.
                  {policy &&
                    ` Recomendado para este serviço: entre ${formatKm(policy.minimumAbsoluteNextChangeInKm)} e ${formatKm(policy.maximumAbsoluteNextChangeInKm)} km.`}
                </p>
              </div>

              <p className="text-xs text-gray-500">
                A data da próxima troca é calculada automaticamente pelo sistema
                {policy
                  ? ` (${policy.intervalMonths} meses a partir de hoje).`
                  : "."}
              </p>

              <Button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover text-white"
              >
                <Save size={18} />
                {loading ? "Salvando..." : "Salvar"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
