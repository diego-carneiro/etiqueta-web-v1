import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useLabels, useLabelsTotal } from "@/api/hooks/useLabels";
import { RECENT_SORT } from "@/api/services/labelsService";
import { useMyCompany } from "@/api/hooks/useCompanies";
import type { LabelsRecord } from "@/api/services/labelsService";
import ErrorState from "@/components/ErrorState";
import { carPath } from "@/lib/usePlateSearch";
import {
  capitalize,
  daysUntil,
  describeService,
  firstName,
  formatTime,
  isSameMonth,
  isToday,
  mainItem,
  monthName,
  useVehiclesInfo,
} from "@/lib/labelInsights";
import {
  C,
  CheckIcon,
  ListMessage,
  PageTitle,
  PILL,
  Pill,
  PlateTag,
  SectionTitle,
  StatCard,
  cardStyle,
} from "@/components/webloja/ui";

const listCard = {
  ...cardStyle,
  borderRadius: 20,
  padding: "22px 22px 10px",
  display: "flex",
  flexDirection: "column" as const,
  gap: 8,
};

const rowStyle = {
  display: "grid",
  gridTemplateColumns: "auto minmax(0, 1fr) auto",
  alignItems: "center",
  gap: 14,
  padding: "12px 8px",
  borderTop: `1px solid ${C.linhaFina}`,
  color: C.preto,
  textDecoration: "none",
  borderRadius: 10,
};

/** Prazo da próxima troca → texto e cor do selo. */
function dueChip(days: number) {
  if (days < 0) {
    const n = Math.abs(days);
    return { text: `Vencida há ${n} ${n === 1 ? "dia" : "dias"}`, ...PILL.forte };
  }
  if (days === 0) return { text: "Vence hoje", ...PILL.leve };
  if (days <= 7) {
    return { text: `Vence em ${days} ${days === 1 ? "dia" : "dias"}`, ...PILL.leve };
  }
  return { text: `Em ${days} dias`, ...PILL.neutro };
}

/** Painel da loja (Correções V1). */
export default function DashboardPage() {
  const { data: company } = useMyCompany();
  // A API devolve no máximo 100 por página: as listas (hoje, próximas trocas,
  // taxa de retorno) usam as 100 etiquetas mais recentes; os totais vêm de
  // GET /labels/total.
  const { data, isLoading, isError, error, refetch, isRefetching } = useLabels(
    {
      params: RECENT_SORT,
      paginationHeaders: { page: 1, pageSize: 100 },
    },
  );

  const now = new Date();
  const { data: totalAll } = useLabelsTotal();
  const { data: totalMonth } = useLabelsTotal({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });
  const storeName = company?.tradeName || company?.legalName || "Sua loja";
  const today = capitalize(
    now.toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
  );

  const stats = useMemo(() => {
    const labels: LabelsRecord[] = data?.data ?? [];
    const thisMonth = labels.filter((l) => isSameMonth(l.createdAt, now));

    // Última etiqueta de cada carro atendido pela loja.
    const byVehicle = new Map<string, LabelsRecord[]>();
    labels.forEach((l) => {
      const list = byVehicle.get(l.vehicleId) ?? [];
      list.push(l);
      byVehicle.set(l.vehicleId, list);
    });
    const vehicles = [...byVehicle.values()].map((list) =>
      [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
    const returned = vehicles.filter((list) => list.length > 1).length;
    const returnRate = vehicles.length
      ? Math.round((returned / vehicles.length) * 100)
      : 0;

    const upcoming = vehicles
      .map((list) => {
        const latest = list[0];
        const item = mainItem(latest);
        return item?.nextChangeDate
          ? { label: latest, days: daysUntil(item.nextChangeDate) }
          : null;
      })
      .filter((x): x is { label: LabelsRecord; days: number } => !!x)
      .filter((x) => x.days >= -60)
      .sort((a, b) => a.days - b.days);

    const dueIn30 = upcoming.filter((x) => x.days >= 0 && x.days <= 30).length;
    const todayLabels = labels
      .filter((l) => isToday(l.createdAt))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5);

    return {
      total: totalAll ?? data?.totalCount ?? labels.length,
      month: totalMonth ?? thisMonth.length,
      returnRate,
      dueIn30,
      upcoming: upcoming.slice(0, 5),
      todayLabels,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, totalAll, totalMonth]);

  const info = useVehiclesInfo(stats.upcoming.map((u) => u.label.vehicleId));

  const joinedAt = company?.createdAt ? new Date(company.createdAt) : null;
  const joinedText = joinedAt
    ? `Desde ${monthName(joinedAt)} de ${joinedAt.getFullYear()}`
    : undefined;

  const value = (n: number | string) => (isLoading ? "…" : n);

  return (
    <div className="wl-page" style={{ gap: 24 }}>
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 14, color: C.suave }}>{today}</span>
          <PageTitle>{storeName}</PageTitle>
        </div>
      </header>

      {isError ? (
        <ErrorState
          error={error}
          title="Não foi possível carregar o painel"
          onRetry={refetch}
          isRetrying={isRefetching}
        />
      ) : (
        <>
          <section
            aria-label="Resumo do mês"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 16,
            }}
          >
            <StatCard
              label={`Etiquetas em ${monthName(now)}`}
              value={value(stats.month)}
            />
            <StatCard
              label="Etiquetas desde a adesão"
              value={value(stats.total)}
              hint={joinedText}
            />
            <StatCard
              label="Clientes que voltaram"
              value={value(`${stats.returnRate}%`)}
              hint="Fizeram a troca seguinte aqui"
            />
            <StatCard
              dark
              label="Trocas vencendo em 30 dias"
              value={value(stats.dueIn30)}
              hint="O app já avisou esses motoristas"
            />
          </section>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 420px), 1fr))",
              gap: 20,
              alignItems: "start",
            }}
          >
            <section aria-labelledby="prox-tit" style={listCard}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <SectionTitle id="prox-tit">Próximas trocas</SectionTitle>
                <Link to="/app/logs" className="wl-link" style={{ fontSize: 14 }}>
                  Ver todas
                </Link>
              </div>
              {isLoading && <ListMessage>Carregando...</ListMessage>}
              {!isLoading && stats.upcoming.length === 0 && (
                <ListMessage>Nenhuma troca prevista por enquanto.</ListMessage>
              )}
              {stats.upcoming.map(({ label, days }) => {
                const vehicle = info.vehicle(label.vehicleId);
                const chip = dueChip(days);
                return (
                  <Link
                    key={label.id}
                    to={carPath(label.vehicleLicensePlate)}
                    className="wl-row"
                    style={rowStyle}
                  >
                    <PlateTag plate={label.vehicleLicensePlate} />
                    <span
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        minWidth: 0,
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: 15 }}>
                        {vehicle
                          ? `${vehicle.model} ${vehicle.year}`
                          : "Carregando..."}
                      </span>
                      <span style={{ fontSize: 13, color: C.suave }}>
                        {info.owner(label.vehicleId) ?? " "}
                      </span>
                    </span>
                    <Pill bg={chip.bg} fg={chip.fg}>
                      {chip.text}
                    </Pill>
                  </Link>
                );
              })}
            </section>

            <section aria-labelledby="ult-tit" style={listCard}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <SectionTitle id="ult-tit">Últimas etiquetas de hoje</SectionTitle>
                <Link to="/app/logs" className="wl-link" style={{ fontSize: 14 }}>
                  Histórico
                </Link>
              </div>
              {isLoading && <ListMessage>Carregando...</ListMessage>}
              {!isLoading && stats.todayLabels.length === 0 && (
                <ListMessage>Nenhuma etiqueta registrada hoje ainda.</ListMessage>
              )}
              {stats.todayLabels.map((label) => (
                <div key={label.id} className="wl-row" style={rowStyle}>
                  <span
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      background: C.azul,
                      color: "#FFFFFF",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    <CheckIcon size={16} />
                  </span>
                  <span
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      minWidth: 0,
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: 15 }}>
                      {label.vehicleLicensePlate} · {describeService(label)}
                    </span>
                    <span style={{ fontSize: 13, color: C.suave }}>
                      Feito por {firstName(label.employeeName)}
                    </span>
                  </span>
                  <span
                    style={{
                      fontSize: 13,
                      color: C.suave,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatTime(label.createdAt)}
                  </span>
                </div>
              ))}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
