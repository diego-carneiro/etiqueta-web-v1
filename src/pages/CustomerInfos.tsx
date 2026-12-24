import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useVehicleByPlate } from "@/api/hooks/useCars";
import { fuelTypeLabel } from "@/api/services/carsService";
import {
  getCustomerById,
  lookupCustomerByPlate,
  type Customer,
} from "@/api/services/customerService";
import type { LabelsRecord } from "@/api/services/labelsService";
import { getSessionCompanyId } from "@/api/hooks/useCompanies";
import ErrorState from "@/components/ErrorState";
import EditLabelDialog from "@/components/EditLabelDialog";
import ApproveCustomer from "@/components/ApproveCustomer";
import { buildNewLabelState } from "@/lib/vehicleNav";
import {
  cleanPlate,
  isPendingVehicle,
  usePlateSearch,
} from "@/lib/usePlateSearch";
import {
  firstName,
  formatDate,
  formatKm,
  isOpenForCorrection,
  itemChipText,
  mainItem,
} from "@/lib/labelInsights";
import {
  BackArrowIcon,
  C,
  CheckIcon,
  LockIcon,
  MercosulPlate,
  PILL,
  Pill,
  SectionTitle,
  StatCard,
  cardStyle,
  oxanium,
} from "@/components/webloja/ui";

/**
 * Tela do carro (Correções V1): placa Mercosul, dados do carro, situação
 * (última troca, óleo usado, próxima troca) e "Etiquetas deste carro".
 */
export default function CustomerInfos() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const statePlate = (location.state as { vehicle?: { licensePlate?: string } })
    ?.vehicle?.licensePlate;
  const plate = cleanPlate(searchParams.get("placa") ?? statePlate ?? "");

  const {
    data: vehicle,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useVehicleByPlate(plate);
  // Motorista: GET /customers/{id} traz tudo (CPF, celular, cidade, status);
  // se a loja não tiver acesso, usa GET /customers/lookup (pela placa).
  const { data: owner } = useQuery({
    queryKey: ["customerOwner", vehicle?.licensePlate, vehicle?.customerId],
    queryFn: async (): Promise<Customer | null> => {
      if (vehicle?.customerId) {
        try {
          return await getCustomerById(vehicle.customerId);
        } catch {
          // segue para a busca pela placa
        }
      }
      const found = await lookupCustomerByPlate(vehicle?.licensePlate as string);
      if (!found) return null;
      return {
        id: found.customerId,
        name: found.name ?? "",
        email: found.email ?? "",
        phoneNumber: found.phoneNumber ?? "",
        isActive: true,
        approvalStatus: found.approvalStatus,
        approvalStatusDescription: found.approvalStatusDescription ?? "",
        vehicles: [],
      };
    },
    enabled: !!vehicle?.licensePlate,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const [otherPlate, setOtherPlate] = useState("");
  const [otherError, setOtherError] = useState("");
  const { search, isSearching } = usePlateSearch();
  const [editingLabel, setEditingLabel] = useState<LabelsRecord | null>(null);

  const handleOtherPlate = async (e: FormEvent) => {
    e.preventDefault();
    const message = await search(otherPlate);
    setOtherError(message);
    if (!message) setOtherPlate("");
  };

  const myCompanyId = getSessionCompanyId();
  const labels = [...(vehicle?.labels ?? [])].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const last = labels[0];
  const lastOil = last ? mainItem(last) : undefined;

  const topBar = (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
      }}
    >
      <Link
        to="/app/dashboard"
        className="wl-link"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          minHeight: 44,
          fontSize: 15,
        }}
      >
        <BackArrowIcon />
        Painel
      </Link>
      <form
        onSubmit={handleOtherPlate}
        noValidate
        style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}
      >
        <label
          htmlFor="placa2"
          style={{ fontSize: 14, color: C.suave, fontWeight: 600 }}
        >
          Outra placa
        </label>
        <input
          id="placa2"
          name="placa"
          placeholder="ABC1D23"
          autoComplete="off"
          value={otherPlate}
          aria-invalid={!!otherError}
          aria-describedby="placa2-msg"
          onChange={(e) => {
            setOtherPlate(cleanPlate(e.target.value));
            if (otherError) setOtherError("");
          }}
          className="wl-campo"
          style={{
            width: 150,
            fontFamily: oxanium,
            fontWeight: 700,
            fontSize: 16,
            letterSpacing: ".14em",
            textTransform: "uppercase",
          }}
        />
        {isSearching && <Loader2 size={18} className="animate-spin" />}
        {otherError && (
          <span
            id="placa2-msg"
            role="alert"
            className="cad-msg"
            style={{ flexBasis: "100%", textAlign: "right" }}
          >
            {otherError}
          </span>
        )}
      </form>
    </div>
  );

  if (!plate) {
    return (
      <div className="wl-page">
        {topBar}
        <p style={{ color: C.suave }}>
          Nenhum carro aberto. Use o Buscar placa para abrir um carro.
        </p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="wl-page">
        {topBar}
        <ErrorState
          error={error}
          title={`Não foi possível abrir o carro ${plate}`}
          onRetry={refetch}
          isRetrying={isRefetching}
        />
      </div>
    );
  }

  if (isLoading || !vehicle) {
    return (
      <div className="wl-page">
        {topBar}
        <p style={{ color: C.suave, display: "flex", gap: 8, alignItems: "center" }}>
          <Loader2 size={18} className="animate-spin" /> Carregando o carro{" "}
          {plate}...
        </p>
      </div>
    );
  }

  // Cliente pendente (Correções V2): vai direto para "Aprovar cliente", sem
  // última troca, próxima troca nem histórico. Sem aprovação não há etiqueta.
  if (isPendingVehicle(vehicle) || (owner && owner.approvalStatus !== 1)) {
    return (
      <div className="wl-page" style={{ gap: 24 }}>
        {topBar}
        <ApproveCustomer vehicle={vehicle} owner={owner} />
      </div>
    );
  }

  const title = [vehicle.brand, vehicle.model].filter(Boolean).join(" ");
  const details = [
    vehicle.year,
    fuelTypeLabel(vehicle.fuelType),
    vehicle.color,
    owner?.name ? `Motorista: ${owner.name}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const approved = (vehicle.approvalStatus ?? 1) === 1;
  const lastHere = last?.companyId === myCompanyId;

  return (
    <div className="wl-page" style={{ gap: 24 }}>
      {topBar}

      <section
        aria-labelledby="carro-tit"
        style={{
          ...cardStyle,
          borderRadius: 24,
          padding: "clamp(20px, 3vw, 32px)",
          display: "flex",
          flexWrap: "wrap",
          gap: 28,
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 24,
            alignItems: "center",
            minWidth: 0,
          }}
        >
          <MercosulPlate plate={vehicle.licensePlate} />
          <div
            style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}
          >
            <h1
              id="carro-tit"
              style={{
                margin: 0,
                fontFamily: oxanium,
                fontWeight: 800,
                fontSize: 28,
                letterSpacing: ".04em",
                textTransform: "uppercase",
              }}
            >
              {title}
            </h1>
            <span style={{ fontSize: 15, color: C.suave }}>{details}</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {approved ? (
                <Pill {...PILL.leve}>
                  <CheckIcon />
                  Cadastro conferido em loja
                </Pill>
              ) : (
                <Pill {...PILL.alerta}>Cadastro aguardando conferência</Pill>
              )}
              <Pill {...PILL.neutro}>
                {labels.length} {labels.length === 1 ? "etiqueta" : "etiquetas"}
              </Pill>
            </div>
          </div>
        </div>
        <button
          type="button"
          className="wl-btn-pri"
          onClick={() =>
            navigate("/app/add-label", { state: buildNewLabelState(vehicle) })
          }
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            minHeight: 52,
            padding: "0 24px",
            border: 0,
            borderRadius: 999,
            background: C.azul,
            color: "#FFFFFF",
            fontWeight: 700,
            fontSize: 16,
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          Nova etiqueta
        </button>
      </section>

      <section
        aria-label="Situação do carro"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
        }}
      >
        <StatCard
          label="Última troca"
          valueSize={26}
          value={last ? formatDate(last.createdAt) : "Sem registro"}
          hint={
            last
              ? `${lastHere ? "Aqui" : `Em ${last.companyName || "outra loja"}`}, com ${formatKm(last.mileage)} km`
              : "Nenhuma etiqueta registrada ainda."
          }
        />
        <StatCard
          label="Óleo usado"
          valueSize={26}
          value={lastOil?.viscosity || (lastOil ? "—" : "Sem registro")}
          hint={
            lastOil
              ? [lastOil.composition, lastOil.brand, lastOil.packageType]
                  .filter(Boolean)
                  .join(" · ")
              : undefined
          }
        />
        <StatCard
          dark
          label="Próxima troca"
          valueSize={26}
          value={lastOil ? `${formatKm(lastOil.nextChangeInKm)} km` : "—"}
          hint={
            lastOil
              ? `ou ${formatDate(lastOil.nextChangeDate)}, o que vier primeiro`
              : "Registre a primeira etiqueta."
          }
        />
      </section>

      <section
        aria-labelledby="hist-tit"
        style={{ display: "flex", flexDirection: "column", gap: 14 }}
      >
        <SectionTitle id="hist-tit">Etiquetas deste carro</SectionTitle>
        {labels.length === 0 && (
          <p style={{ margin: 0, color: C.suave, fontSize: 15 }}>
            Este carro ainda não tem etiquetas. Toque em “Nova etiqueta” para
            registrar a primeira.
          </p>
        )}
        {labels.map((label) => {
          const open =
            isOpenForCorrection(label.createdAt) &&
            label.companyId === myCompanyId;
          return (
            <article
              key={label.id}
              style={{
                ...cardStyle,
                padding: "20px 22px",
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                gap: "16px 24px",
                alignItems: "start",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span
                  style={{
                    fontFamily: oxanium,
                    fontWeight: 800,
                    fontSize: 20,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {formatDate(label.createdAt)}
                </span>
                <span style={{ fontSize: 14, color: C.suave }}>
                  {formatKm(label.mileage)} km
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontWeight: 700, fontSize: 15 }}>
                  {label.companyName || "Loja parceira"}
                </span>
                <span style={{ fontSize: 14, color: C.suave }}>
                  Feito por {firstName(label.employeeName) || "—"}
                </span>
              </div>
              <ul
                style={{
                  listStyle: "none",
                  margin: 0,
                  padding: 0,
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                {(label.itemsApplied ?? []).map((item) => (
                  <li
                    key={item.id}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: 13,
                      fontWeight: 700,
                      padding: "6px 10px",
                      borderRadius: 10,
                      background: C.gelo,
                      color: C.azulEscuro,
                    }}
                  >
                    <CheckIcon size={13} />
                    {itemChipText(item)}
                  </li>
                ))}
              </ul>
              {open ? (
                <span
                  style={{
                    justifySelf: "end",
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    alignItems: "center",
                  }}
                >
                  <Pill {...PILL.leve}>Aberto para correção</Pill>
                  <button
                    type="button"
                    onClick={() => setEditingLabel(label)}
                    className="wl-ico"
                    style={{
                      minHeight: 36,
                      padding: "0 12px",
                      borderRadius: 10,
                      border: "1.5px solid #C9D4E6",
                      background: "#FFFFFF",
                      color: C.preto,
                      fontWeight: 700,
                      fontSize: 13,
                    }}
                  >
                    Corrigir
                  </button>
                </span>
              ) : (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 13,
                    color: C.suave,
                    justifySelf: "end",
                  }}
                >
                  <LockIcon />
                  Registro fechado
                </span>
              )}
            </article>
          );
        })}
        <p style={{ margin: 0, fontSize: 13, color: C.suave }}>
          Correções só nas primeiras 24 horas depois do registro.
        </p>
      </section>

      <EditLabelDialog
        label={editingLabel}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setEditingLabel(null);
            void refetch();
          }
        }}
      />
    </div>
  );
}
