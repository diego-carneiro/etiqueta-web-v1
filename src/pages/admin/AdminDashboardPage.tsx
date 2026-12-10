import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminPanel } from "@/api/hooks/useAdminPanel";
import ErrorState from "@/components/ErrorState";

const APPROVAL_LABEL: Record<number, string> = {
  0: "Pendente",
  1: "Aprovada",
  2: "Rejeitada",
};

const APPROVAL_STYLE: Record<number, string> = {
  0: "bg-yellow-50 text-yellow-700",
  1: "bg-brand-light text-brand",
  2: "bg-red-50 text-red-600",
};

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("pt-BR") : "-";

/** `yyyy-mm-dd` → ISO do início/fim do dia local. */
const toIso = (value: string, endOfDay: boolean) =>
  value
    ? new Date(`${value}T${endOfDay ? "23:59:59" : "00:00:00"}`).toISOString()
    : undefined;

export default function AdminDashboardPage() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filters = useMemo(
    () => ({ dateFrom: toIso(dateFrom, false), dateTo: toIso(dateTo, true) }),
    [dateFrom, dateTo],
  );
  const { data, isLoading, isError, error, refetch, isRefetching } =
    useAdminPanel(filters);

  const summaries = useMemo(
    () =>
      [...(data?.companySummaries ?? [])].sort(
        (a, b) => b.labelCount - a.labelCount,
      ),
    [data?.companySummaries],
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brand-light">
        <p className="text-gray-500 text-lg">Carregando dados do painel...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brand-light">
        <ErrorState
          error={error}
          title="Não foi possível carregar o painel"
          onRetry={refetch}
          isRetrying={isRefetching}
        />
      </div>
    );
  }

  const indicators = [
    { label: "Etiquetas no sistema", value: data?.totalLabelsInSystem },
    { label: "Etiquetas neste mês", value: data?.labelsGeneratedThisMonth },
    { label: "Lojas cadastradas", value: data?.totalCompanies },
    { label: "Lojas aprovadas", value: data?.verifiedCompanies },
    { label: "Lojas pendentes", value: data?.pendingCompanies },
    { label: "Lojas rejeitadas", value: data?.rejectedCompanies },
  ];

  return (
    <div className="flex flex-col h-screen bg-brand-light p-12 overflow-hidden gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-2xl font-extrabold text-brand">
          Painel administrativo
        </h1>
        <div className="flex items-end gap-3">
          <div>
            <label
              htmlFor="dateFrom"
              className="text-sm font-medium text-gray-700 mb-1 block"
            >
              De
            </label>
            <input
              id="dateFrom"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="dateTo"
              className="text-sm font-medium text-gray-700 mb-1 block"
            >
              Até
            </label>
            <input
              id="dateTo"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {indicators.map((item) => (
          <Card key={item.label} className="shadow-sm border-none bg-white">
            <CardContent className="flex flex-col p-5">
              <p className="text-sm text-gray-500 font-medium">{item.label}</p>
              <p className="font-display text-3xl font-extrabold text-brand mt-2">
                {item.value ?? 0}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex-1 bg-white rounded-xl shadow-sm overflow-y-auto p-6">
        <h2 className="font-semibold text-brand-black mb-3">
          Etiquetas por loja
        </h2>
        {summaries.length === 0 ? (
          <p className="text-gray-500">Nenhuma loja no período.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Loja</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead>Cadastro</TableHead>
                <TableHead>Etiquetas</TableHead>
                <TableHead>Última etiqueta</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summaries.map((company) => (
                <TableRow key={company.companyId}>
                  <TableCell>{company.companyName ?? "-"}</TableCell>
                  <TableCell>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${APPROVAL_STYLE[company.approvalStatus] ?? ""}`}
                    >
                      {APPROVAL_LABEL[company.approvalStatus] ??
                        company.approvalStatusDescription ??
                        "-"}
                    </span>
                  </TableCell>
                  <TableCell>{formatDate(company.createdAt)}</TableCell>
                  <TableCell>{company.labelCount}</TableCell>
                  <TableCell>{formatDate(company.lastLabelDate)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
