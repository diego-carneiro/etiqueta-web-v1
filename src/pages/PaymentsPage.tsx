import { useMemo } from "react";
import { usePayments } from "@/api/hooks/usePayments";
import { useQueries } from "@tanstack/react-query";
import { labelsTotalQuery, useLabelsTotal } from "@/api/hooks/useLabels";
import { useMyCompany } from "@/api/hooks/useCompanies";
import type { Payment } from "@/api/services/paymentsService";
import ErrorState from "@/components/ErrorState";
import {
  capitalize,
  formatDate,
  monthName,
} from "@/lib/labelInsights";
import {
  C,
  PageTitle,
  PILL,
  Pill,
  SectionTitle,
  StatCard,
  cardStyle,
} from "@/components/webloja/ui";

/** PaymentStatusEnum: 1 = Em aberto, 2 = Paga, 3 = Vencida. */
const STATUS = {
  1: { text: "Em aberto", ...PILL.leve },
  2: { text: "Paga", ...PILL.ok },
  3: { text: "Vencida", ...PILL.erro },
} as const;

const statusOf = (p: Payment) => STATUS[(p.status as 1 | 2 | 3) ?? 1] ?? STATUS[1];

/** Vencimento: dia 20 do mês seguinte ao mês de referência. */
const dueDateOf = (p: Payment) => {
  if (p.dueDate) return p.dueDate;
  const ref = new Date(p.createdAt);
  return new Date(ref.getFullYear(), ref.getMonth() + 1, 20, 12).toISOString();
};

/**
 * Regra da marca (Correções V2): nada de R$ real nas telas. Até o preço ser
 * decidido, todo valor aparece como "R$ 000,00" com o selo EXEMPLO. O valor
 * de verdade virá do fechamento do mês no Admin UnionX.
 */
const PLACEHOLDER_MONEY = "R$ 000,00";

function ExampleTag() {
  return (
    <span
      style={{
        display: "inline-block",
        fontSize: 10,
        fontWeight: 800,
        letterSpacing: ".14em",
        padding: "2px 6px",
        borderRadius: 4,
        border: `1px solid ${C.suave}`,
        color: C.suave,
        verticalAlign: "middle",
      }}
    >
      EXEMPLO
    </span>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Faturas (Correções V1). A UnionX fecha o mês e envia a fatura; o pagamento
 * não é feito pelo sistema — sem forma de pagamento, filtros ou exportação.
 */
export default function PaymentsPage() {
  const { data: company } = useMyCompany();
  const { data, isLoading, isError, error, refetch, isRefetching } =
    usePayments({}, 1, 50);

  const now = new Date();
  const joinedAt = company?.createdAt ? new Date(company.createdAt) : null;

  // Etiquetas de cada mês faturado: GET /labels/total por mês (sem paginar).
  const refMonths = (data?.data ?? []).map((p) => new Date(p.createdAt));
  const monthTotals = useQueries({
    queries: refMonths.map((ref) =>
      labelsTotalQuery({ month: ref.getMonth() + 1, year: ref.getFullYear() }),
    ),
  });
  const totalsKey = monthTotals.map((q) => q.data ?? "").join(",");
  const countFor = (ref: Date) => {
    const i = refMonths.findIndex(
      (d) =>
        d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth(),
    );
    return i >= 0 ? (monthTotals[i]?.data ?? null) : null;
  };
  const { data: currentTotal } = useLabelsTotal({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });

  const invoices = useMemo(() => {
    const list = [...(data?.data ?? [])].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    return list.map((p) => {
      const ref = new Date(p.createdAt);
      const lastDay = new Date(ref.getFullYear(), ref.getMonth() + 1, 0);
      const startDay =
        joinedAt &&
        joinedAt.getFullYear() === ref.getFullYear() &&
        joinedAt.getMonth() === ref.getMonth()
          ? joinedAt.getDate()
          : 1;
      const month = ref.getMonth() + 1;
      return {
        payment: p,
        month: `${capitalize(monthName(ref))} de ${ref.getFullYear()}`,
        shortMonth: capitalize(monthName(ref)),
        period: `${pad(startDay)}/${pad(month)} a ${pad(lastDay.getDate())}/${pad(month)}`,
        count: countFor(ref),
        due: dueDateOf(p),
        status: statusOf(p),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, totalsKey, company?.createdAt]);

  const currentCount = currentTotal ?? null;
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const open = invoices.find((i) => i.payment.status === 1);
  const overdue = invoices.filter((i) => i.payment.status === 3);

  return (
    <div className="wl-page">
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <PageTitle>Faturas</PageTitle>
        <span style={{ fontSize: 15, color: C.suave }}>
          A cobrança da loja é mensal, pela quantidade de etiquetas do mês.
        </span>
      </div>

      <div className="fa-info" role="note">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6M12 7.5h.01" />
        </svg>
        <span>
          A UnionX fecha o mês e envia a fatura para a loja. O pagamento não é
          feito por aqui.
        </span>
      </div>

      {isError ? (
        <ErrorState
          error={error}
          title="Não foi possível carregar as faturas"
          onRetry={refetch}
          isRetrying={isRefetching}
        />
      ) : (
        <>
          <section
            aria-label="Resumo"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 16,
            }}
          >
            <StatCard
              label={`${capitalize(monthName(now))}, em andamento`}
              value={currentCount ?? "…"}
              hint={`Etiquetas até agora. O mês fecha em ${pad(monthEnd.getDate())}/${pad(monthEnd.getMonth() + 1)}.`}
            />
            <StatCard
              label="Fatura em aberto"
              valueSize={30}
              value={isLoading ? "…" : PLACEHOLDER_MONEY}
              extra={isLoading ? undefined : <ExampleTag />}
              hint={
                open
                  ? `${open.shortMonth} · vence em ${formatDate(open.due)}`
                  : "Nenhuma fatura em aberto."
              }
            />
            <StatCard
              dark
              label="Situação da loja"
              valueSize={30}
              value={overdue.length ? "Com fatura vencida" : "Em dia"}
              valueColor={overdue.length ? "#FF8A8A" : C.verde}
              hint={
                overdue.length
                  ? `${overdue.length} ${overdue.length === 1 ? "fatura vencida" : "faturas vencidas"}. Fale com a UnionX.`
                  : "Nenhuma fatura vencida."
              }
            />
          </section>

          <section
            aria-labelledby="fa-tit"
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            <SectionTitle id="fa-tit">Faturas da loja</SectionTitle>
            <div style={{ ...cardStyle, overflowX: "auto" }}>
              <table
                className="wl-table"
                style={{
                  width: "100%",
                  minWidth: 720,
                  borderCollapse: "collapse",
                  fontSize: 15,
                }}
              >
                <thead>
                  <tr style={{ textAlign: "left", fontSize: 13, color: C.suave }}>
                    <th scope="col" style={{ padding: "14px 18px", fontWeight: 700 }}>
                      Mês
                    </th>
                    <th scope="col" style={{ padding: "14px 12px", fontWeight: 700 }}>
                      Etiquetas
                    </th>
                    <th scope="col" style={{ padding: "14px 12px", fontWeight: 700 }}>
                      Valor
                    </th>
                    <th scope="col" style={{ padding: "14px 12px", fontWeight: 700 }}>
                      Vencimento
                    </th>
                    <th
                      scope="col"
                      style={{ padding: "14px 18px", fontWeight: 700, textAlign: "right" }}
                    >
                      Situação
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading && (
                    <tr style={{ borderTop: `1px solid ${C.linhaFina}` }}>
                      <td colSpan={5} style={{ padding: 18, color: C.suave }}>
                        Carregando faturas...
                      </td>
                    </tr>
                  )}
                  {!isLoading && invoices.length === 0 && (
                    <tr style={{ borderTop: `1px solid ${C.linhaFina}` }}>
                      <td colSpan={5} style={{ padding: 18, color: C.suave }}>
                        Nenhuma fatura ainda. A primeira chega quando o mês
                        fechar.
                      </td>
                    </tr>
                  )}
                  {invoices.map((i) => (
                    <tr
                      key={i.payment.id}
                      style={{ borderTop: `1px solid ${C.linhaFina}` }}
                    >
                      <td style={{ padding: "14px 18px" }}>
                        <span style={{ display: "flex", flexDirection: "column" }}>
                          <span style={{ fontWeight: 700 }}>{i.month}</span>
                          <span style={{ fontSize: 13, color: C.suave }}>
                            {i.period}
                          </span>
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "14px 12px",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {i.count ?? "…"}
                      </td>
                      <td
                        style={{
                          padding: "14px 12px",
                          whiteSpace: "nowrap",
                          fontWeight: 700,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          {PLACEHOLDER_MONEY}
                          <ExampleTag />
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "14px 12px",
                          fontVariantNumeric: "tabular-nums",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatDate(i.due)}
                      </td>
                      <td style={{ padding: "14px 18px", textAlign: "right" }}>
                        <Pill bg={i.status.bg} fg={i.status.fg}>
                          {i.status.text}
                        </Pill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px 16px",
                alignItems: "center",
                fontSize: 13,
                color: C.suave,
              }}
            >
              <span>Situações:</span>
              <Pill {...PILL.leve} style={{ padding: "4px 10px" }}>
                Em aberto
              </Pill>
              <Pill {...PILL.ok} style={{ padding: "4px 10px" }}>
                Paga
              </Pill>
              <Pill {...PILL.erro} style={{ padding: "4px 10px" }}>
                Vencida
              </Pill>
            </div>
            <p style={{ margin: 0, fontSize: 13, color: C.suave }}>
              Valores marcados como EXEMPLO são fictícios. O valor real vem na
              fatura enviada pela UnionX no fechamento do mês.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
