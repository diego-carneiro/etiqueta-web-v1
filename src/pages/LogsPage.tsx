import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLabels, useLabelsTotal } from "@/api/hooks/useLabels";
import { getSessionCompanyId } from "@/api/hooks/useCompanies";
import { useEmployees } from "@/api/hooks/useEmployee";
import type { LabelsRecord } from "@/api/services/labelsService";
import ErrorState from "@/components/ErrorState";
import EditLabelDialog from "@/components/EditLabelDialog";
import { carPath, cleanPlate } from "@/lib/usePlateSearch";
import {
  DAY_MS,
  carName,
  describeService,
  firstName,
  formatTime,
  isOpenForCorrection,
  monthName,
  useVehiclesInfo,
} from "@/lib/labelInsights";
import {
  C,
  PageTitle,
  PILL,
  Pill,
  cardStyle,
  chipColors,
  oxanium,
} from "@/components/webloja/ui";

const PAGE_SIZE = 10;
const PERIODS = ["Hoje", "7 dias", "30 dias", "Tudo"] as const;
type Period = (typeof PERIODS)[number];

function periodStart(period: Period): string | undefined {
  if (period === "Tudo") return undefined;
  const start = new Date();
  if (period === "Hoje") {
    start.setHours(0, 0, 0, 0);
    return start.toISOString();
  }
  const days = period === "7 dias" ? 7 : 30;
  return new Date(Date.now() - days * DAY_MS).toISOString();
}

const whenText = (iso: string) => {
  const d = new Date(iso);
  const date = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  return `${date} · ${formatTime(iso)}`;
};

const th = {
  padding: "14px 12px",
  fontWeight: 700,
} as const;

/** Histórico (Correções V1): todas as etiquetas registradas pela loja. */
export default function LogsPage() {
  const [plateInput, setPlateInput] = useState("");
  const [plate, setPlate] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [period, setPeriod] = useState<Period>("30 dias");
  const [page, setPage] = useState(1);
  const [editingLabel, setEditingLabel] = useState<LabelsRecord | null>(null);

  // A placa filtra enquanto se digita (com uma pequena espera).
  useEffect(() => {
    const timer = setTimeout(() => {
      setPlate(plateInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [plateInput]);

  const now = new Date();
  const { data: monthTotal } = useLabelsTotal({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });
  const { data: employeesData } = useEmployees({
    params: { companyId: getSessionCompanyId() || undefined },
    paginationHeaders: { page: 1, pageSize: 100 },
  });
  const employees = employeesData?.data ?? [];

  // Calculado só quando o período muda (senão a consulta mudaria a cada render).
  const dateFrom = useMemo(() => periodStart(period), [period]);
  const { data, isLoading, isError, error, refetch, isRefetching } = useLabels({
    params: {
      licensePlate: plate || undefined,
      employeeId: employeeId || undefined,
      dateFrom,
    },
    paginationHeaders: { page, pageSize: PAGE_SIZE },
  });
  const rows = data?.data ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const info = useVehiclesInfo(rows.map((r) => r.vehicleId));


  return (
    <div className="wl-page">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <PageTitle>Histórico</PageTitle>
          <span style={{ fontSize: 15, color: C.suave }}>
            Todas as etiquetas registradas pela loja.
          </span>
        </div>
        <span style={{ fontSize: 15, color: C.suave }}>
          <strong
            style={{
              fontFamily: oxanium,
              fontSize: 22,
              color: C.preto,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {monthTotal ?? "…"}
          </strong>{" "}
          {monthTotal === 1 ? "etiqueta" : "etiquetas"} em {monthName(now)}
        </span>
      </div>

      <form
        onSubmit={(e) => e.preventDefault()}
        style={{
          ...cardStyle,
          padding: "16px 18px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label htmlFor="h-placa" style={{ fontWeight: 700, fontSize: 13 }}>
            Placa
          </label>
          <input
            id="h-placa"
            className="wl-campo"
            placeholder="ABC1D23"
            value={plateInput}
            onChange={(e) => setPlateInput(cleanPlate(e.target.value))}
            style={{
              width: 150,
              fontFamily: oxanium,
              fontWeight: 700,
              letterSpacing: ".12em",
              textTransform: "uppercase",
            }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label htmlFor="h-func" style={{ fontWeight: 700, fontSize: 13 }}>
            Funcionário
          </label>
          <select
            id="h-func"
            className="wl-campo"
            style={{ width: 180 }}
            value={employeeId}
            onChange={(e) => {
              setEmployeeId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span id="h-per" style={{ fontWeight: 700, fontSize: 13 }}>
            Período
          </span>
          <div
            role="group"
            aria-labelledby="h-per"
            style={{ display: "flex", flexWrap: "wrap", gap: 6 }}
          >
            {PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                className="wl-chip"
                aria-pressed={p === period}
                onClick={() => {
                  setPeriod(p);
                  setPage(1);
                }}
                style={{
                  minHeight: 44,
                  padding: "0 14px",
                  borderRadius: 10,
                  fontWeight: 700,
                  fontSize: 14,
                  borderWidth: 1.5,
                  borderStyle: "solid",
                  ...chipColors(p === period),
                }}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </form>

      {isError ? (
        <ErrorState
          error={error}
          title="Não foi possível carregar o histórico"
          onRetry={refetch}
          isRetrying={isRefetching}
        />
      ) : (
        <>
          <div style={{ ...cardStyle, overflowX: "auto" }}>
            <table
              className="wl-table"
              style={{
                width: "100%",
                minWidth: 760,
                borderCollapse: "collapse",
                fontSize: 15,
              }}
            >
              <thead>
                <tr style={{ textAlign: "left", fontSize: 13, color: C.suave }}>
                  <th scope="col" style={{ ...th, padding: "14px 18px" }}>
                    Data e hora
                  </th>
                  <th scope="col" style={th}>
                    Placa
                  </th>
                  <th scope="col" style={th}>
                    Serviço
                  </th>
                  <th scope="col" style={th}>
                    Feito por
                  </th>
                  <th
                    scope="col"
                    style={{ ...th, padding: "14px 18px", textAlign: "right" }}
                  >
                    Registro
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr style={{ borderTop: `1px solid ${C.linhaFina}` }}>
                    <td colSpan={5} style={{ padding: 18, color: C.suave }}>
                      Carregando histórico...
                    </td>
                  </tr>
                )}
                {!isLoading && rows.length === 0 && (
                  <tr style={{ borderTop: `1px solid ${C.linhaFina}` }}>
                    <td colSpan={5} style={{ padding: 18, color: C.suave }}>
                      Nenhuma etiqueta encontrada com esses filtros.
                    </td>
                  </tr>
                )}
                {rows.map((row) => {
                  const open = isOpenForCorrection(row.createdAt);
                  const vehicle = info.vehicle(row.vehicleId);
                  return (
                    <tr
                      key={row.id}
                      style={{ borderTop: `1px solid ${C.linhaFina}` }}
                    >
                      <td
                        style={{
                          padding: "12px 18px",
                          fontVariantNumeric: "tabular-nums",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {whenText(row.createdAt)}
                      </td>
                      <td style={{ padding: 12 }}>
                        <Link
                          to={carPath(row.vehicleLicensePlate)}
                          style={{
                            fontFamily: oxanium,
                            fontWeight: 700,
                            fontSize: 14,
                            letterSpacing: ".12em",
                            border: `2px solid ${C.preto}`,
                            borderRadius: 6,
                            padding: "3px 8px",
                            color: C.preto,
                            textDecoration: "none",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {row.vehicleLicensePlate}
                        </Link>
                      </td>
                      <td style={{ padding: 12 }}>
                        <span style={{ display: "flex", flexDirection: "column" }}>
                          <span style={{ fontWeight: 700 }}>
                            {describeService(row)}
                          </span>
                          <span style={{ fontSize: 13, color: C.suave }}>
                            {vehicle ? carName(vehicle) : " "}
                          </span>
                        </span>
                      </td>
                      <td style={{ padding: 12 }}>
                        {firstName(row.employeeName)}
                      </td>
                      <td style={{ padding: "12px 18px", textAlign: "right" }}>
                        {open ? (
                          <span
                            style={{
                              display: "inline-flex",
                              gap: 8,
                              alignItems: "center",
                              justifyContent: "flex-end",
                              flexWrap: "wrap",
                            }}
                          >
                            <Pill {...PILL.leve}>Aberto para correção</Pill>
                            <button
                              type="button"
                              className="wl-ico"
                              onClick={() => setEditingLabel(row)}
                              style={{
                                minHeight: 32,
                                padding: "0 10px",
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
                          <Pill {...PILL.neutro}>Fechado</Pill>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              fontSize: 14,
              color: C.suave,
            }}
          >
            <span>
              Mostrando {rows.length} de {totalCount}
            </span>
            <span style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{
                  minHeight: 44,
                  padding: "0 16px",
                  borderRadius: 10,
                  border: "1.5px solid #C9D4E6",
                  background: "#FFFFFF",
                  fontWeight: 700,
                  color: C.preto,
                  cursor: page <= 1 ? "default" : "pointer",
                  opacity: page <= 1 ? 0.5 : 1,
                }}
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                style={{
                  minHeight: 44,
                  padding: "0 16px",
                  borderRadius: 10,
                  border: `1.5px solid ${C.azul}`,
                  background: "#FFFFFF",
                  fontWeight: 700,
                  color: C.azul,
                  cursor: page >= totalPages ? "default" : "pointer",
                  opacity: page >= totalPages ? 0.5 : 1,
                }}
              >
                Próxima
              </button>
            </span>
          </div>
        </>
      )}

      <EditLabelDialog
        label={editingLabel}
        onOpenChange={(open) => !open && setEditingLabel(null)}
      />
    </div>
  );
}
