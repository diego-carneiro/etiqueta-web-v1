import { useMemo, useState } from "react";
import {
  BadgeDollarSign,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Pencil,
  Plus,
  WalletCards,
  WalletMinimal,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ErrorState from "@/components/ErrorState";
import { feedback } from "@/lib/feedback";
import { useCompanies } from "@/api/hooks/useCompanies";
import {
  useCreatePayment,
  useExportPaymentsCsv,
  usePayPayment,
  usePaymentStatuses,
  usePaymentSummary,
  usePayments,
  useUpdatePayment,
  useUpdatePaymentStatus,
} from "@/api/hooks/usePayments";
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  type Payment,
  type PaymentFilters,
} from "@/api/services/paymentsService";

const PAGE_SIZE = 10;
// Lista de lojas para os filtros e para a criação de cobranças (admin).
const COMPANIES_DROPDOWN_SIZE = 100;

const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const STATUS_STYLE: Record<number, string> = {
  1: "bg-yellow-50 text-yellow-700",
  2: "bg-brand-light text-brand",
  3: "bg-red-50 text-red-600",
};

const selectClass =
  "w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/40";

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("pt-BR") : "--/--/----";

/** `yyyy-mm-dd` do input de data → ISO (meio-dia, evita virar o dia por fuso). */
const dateInputToIso = (value: string) =>
  value ? new Date(`${value}T12:00:00`).toISOString() : null;

const isoToDateInput = (value: string | null) =>
  value ? new Date(value).toISOString().slice(0, 10) : "";

type PaymentForm = {
  companyId: string;
  paymentDate: string;
  paymentMethod: number;
  amount: string;
};

const EMPTY_FORM: PaymentForm = {
  companyId: "",
  paymentDate: "",
  paymentMethod: 1,
  amount: "",
};

type PaymentsViewProps = {
  /** Admin: todas as lojas, filtros por loja e ações. Loja: somente leitura. */
  isAdmin: boolean;
};

export default function PaymentsView({ isAdmin }: PaymentsViewProps) {
  const currentYear = new Date().getFullYear();
  const [filters, setFilters] = useState<PaymentFilters>({});
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Payment | null>(null);
  const [form, setForm] = useState<PaymentForm>(EMPTY_FORM);
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null);

  const paymentsQuery = usePayments(filters, page, PAGE_SIZE);
  const summaryQuery = usePaymentSummary(filters.companyId);
  const { data: statusOptions } = usePaymentStatuses();
  const { data: companiesData } = useCompanies(
    1,
    COMPANIES_DROPDOWN_SIZE,
    isAdmin,
  );
  const companies = isAdmin ? (companiesData?.data ?? []) : [];

  const createPayment = useCreatePayment();
  const updatePayment = useUpdatePayment();
  const updateStatus = useUpdatePaymentStatus();
  const payPayment = usePayPayment();
  const exportCsv = useExportPaymentsCsv();

  // Status vindos da API, com o nome em português quando conhecido.
  const statuses = useMemo(() => {
    const ids = statusOptions?.length
      ? statusOptions.map((s) => s.id)
      : Object.keys(PAYMENT_STATUSES).map(Number);
    return ids.map((id) => ({
      id,
      label:
        PAYMENT_STATUSES[id] ??
        statusOptions?.find((s) => s.id === id)?.name ??
        String(id),
    }));
  }, [statusOptions]);

  const payments = paymentsQuery.data?.data ?? [];
  const totalPages = paymentsQuery.data?.totalPages ?? 0;
  const summary = summaryQuery.data;

  const updateFilter = (patch: Partial<PaymentFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };

  const toggleStatusCard = (status: number) =>
    updateFilter({ status: filters.status === status ? undefined : status });

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, companyId: filters.companyId ?? "" });
    setDialogOpen(true);
  };

  const openEdit = (payment: Payment) => {
    setEditing(payment);
    setForm({
      companyId: payment.companyId,
      paymentDate: isoToDateInput(payment.paymentDate),
      paymentMethod: payment.paymentMethod,
      amount: String(payment.amount),
    });
    setDialogOpen(true);
  };

  const handleSave = () => {
    const amount = Number(form.amount.replace(",", "."));
    if (!editing && !form.companyId) {
      feedback.error({
        title: "Loja não selecionada",
        message: "Selecione a loja da cobrança.",
      });
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      feedback.error({
        title: "Valor inválido",
        message: "Informe um valor maior que zero.",
      });
      return;
    }

    const payload = {
      paymentDate: dateInputToIso(form.paymentDate),
      paymentMethod: form.paymentMethod,
      amount,
    };
    const close = { onSuccess: () => setDialogOpen(false) };

    if (editing) {
      updatePayment.mutate({ paymentId: editing.id, ...payload }, close);
    } else {
      createPayment.mutate({ companyId: form.companyId, ...payload }, close);
    }
  };

  const runRowAction = (paymentId: string, action: () => void) => {
    setBusyPaymentId(paymentId);
    action();
  };
  const clearBusy = { onSettled: () => setBusyPaymentId(null) };

  const isSaving = createPayment.isPending || updatePayment.isPending;

  const summaryCards = [
    {
      status: 2,
      label: "Faturas pagas",
      value: summary?.paidPaymentsCount,
      icon: WalletMinimal,
      iconClass: "text-brand",
      bgClass: "bg-brand-light",
      ringClass: "ring-brand",
    },
    {
      status: 1,
      label: "Faturas pendentes",
      value: summary?.pendingPaymentsCount,
      icon: WalletCards,
      iconClass: "text-yellow-600",
      bgClass: "bg-yellow-100",
      ringClass: "ring-yellow-400",
    },
    {
      status: 3,
      label: "Faturas vencidas",
      value: summary?.overduePaymentsCount,
      icon: BadgeDollarSign,
      iconClass: "text-red-600",
      bgClass: "bg-red-100",
      ringClass: "ring-red-300",
    },
  ];

  return (
    <div className="flex flex-col h-screen bg-brand-light p-12 overflow-hidden">
      <div className="flex flex-wrap justify-between items-start gap-6 mb-8">
        <div className="flex gap-6">
          {summaryCards.map((card) => (
            <Card
              key={card.status}
              onClick={() => toggleStatusCard(card.status)}
              className={`cursor-pointer bg-white border-none shadow-sm hover:shadow-md transition-all ${
                filters.status === card.status ? `ring-2 ${card.ringClass}` : ""
              }`}
            >
              <CardContent className="flex items-center gap-3 px-5 py-3">
                <div
                  className={`flex items-center justify-center w-9 h-9 rounded-lg ${card.bgClass}`}
                >
                  <card.icon className={`h-4 w-4 ${card.iconClass}`} />
                </div>
                <div>
                  <p className="font-display text-base font-extrabold text-brand-black">
                    {summaryQuery.isLoading ? "…" : (card.value ?? 0)}
                  </p>
                  <p className="text-sm text-gray-500">{card.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          {isAdmin && (
            <div className="w-56">
              <label className="text-sm font-medium text-gray-700 mb-1 block">
                Loja
              </label>
              <select
                value={filters.companyId ?? ""}
                onChange={(e) =>
                  updateFilter({ companyId: e.target.value || undefined })
                }
                className={selectClass}
              >
                <option value="">Todas</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.tradeName || c.legalName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="w-36">
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Status
            </label>
            <select
              value={filters.status ?? ""}
              onChange={(e) =>
                updateFilter({
                  status: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className={selectClass}
            >
              <option value="">Todos</option>
              {statuses.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="w-36">
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Mês
            </label>
            <select
              value={filters.month ?? ""}
              onChange={(e) =>
                updateFilter({
                  month: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className={selectClass}
            >
              <option value="">Todos</option>
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="w-28">
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Ano
            </label>
            <select
              value={filters.year ?? ""}
              onChange={(e) =>
                updateFilter({
                  year: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className={selectClass}
            >
              <option value="">Todos</option>
              {[0, 1, 2, 3].map((offset) => (
                <option key={offset} value={currentYear - offset}>
                  {currentYear - offset}
                </option>
              ))}
            </select>
          </div>

          <Button
            variant="outline"
            onClick={() => exportCsv.mutate(filters)}
            disabled={exportCsv.isPending}
            className="bg-white"
          >
            {exportCsv.isPending ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Download />
            )}
            Exportar CSV
          </Button>

          {isAdmin && (
            <Button
              onClick={openCreate}
              className="bg-brand hover:bg-brand-hover text-white"
            >
              <Plus />
              Nova cobrança
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          {paymentsQuery.isError ? (
            <ErrorState
              error={paymentsQuery.error}
              title="Não foi possível carregar os pagamentos"
              onRetry={paymentsQuery.refetch}
              isRetrying={paymentsQuery.isRefetching}
            />
          ) : paymentsQuery.isLoading ? (
            <p className="text-gray-500">Carregando...</p>
          ) : payments.length === 0 ? (
            <p className="text-gray-500">
              Nenhum pagamento encontrado para os filtros selecionados.
            </p>
          ) : (
            <Table className="w-full">
              <TableHeader>
                <TableRow className="border-b border-gray-200">
                  {isAdmin && <TableHead>Loja</TableHead>}
                  <TableHead>Valor</TableHead>
                  <TableHead>Forma de pagamento</TableHead>
                  <TableHead>Data de pagamento</TableHead>
                  <TableHead>Criado em</TableHead>
                  <TableHead>Status</TableHead>
                  {isAdmin && <TableHead>Ações</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => {
                  const busy = busyPaymentId === payment.id;
                  return (
                    <TableRow
                      key={payment.id}
                      className="border-b border-gray-100 hover:bg-brand-light/60 text-gray-700"
                    >
                      {isAdmin && (
                        <TableCell className="py-3">
                          {payment.companyName ?? "-"}
                        </TableCell>
                      )}
                      <TableCell className="py-3">
                        {currency.format(payment.amount)}
                      </TableCell>
                      <TableCell className="py-3">
                        {PAYMENT_METHODS[payment.paymentMethod] ?? "-"}
                      </TableCell>
                      <TableCell className="py-3">
                        {formatDate(payment.paymentDate)}
                      </TableCell>
                      <TableCell className="py-3">
                        {formatDate(payment.createdAt)}
                      </TableCell>
                      <TableCell className="py-3">
                        {isAdmin ? (
                          <select
                            aria-label="Alterar status"
                            value={payment.status}
                            disabled={busy}
                            onChange={(e) =>
                              runRowAction(payment.id, () =>
                                updateStatus.mutate(
                                  {
                                    paymentId: payment.id,
                                    status: Number(e.target.value),
                                  },
                                  clearBusy,
                                ),
                              )
                            }
                            className={`rounded-full px-3 py-1 text-xs font-medium border-0 ${STATUS_STYLE[payment.status] ?? ""}`}
                          >
                            {statuses.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_STYLE[payment.status] ?? ""}`}
                          >
                            {PAYMENT_STATUSES[payment.status] ?? "-"}
                          </span>
                        )}
                      </TableCell>
                      {isAdmin && (
                        <TableCell className="py-3">
                          <div className="flex gap-2">
                            {payment.status !== 2 && (
                              <Button
                                size="sm"
                                disabled={busy}
                                onClick={() =>
                                  runRowAction(payment.id, () =>
                                    payPayment.mutate(payment.id, clearBusy),
                                  )
                                }
                                className="bg-brand hover:bg-brand-hover text-white"
                              >
                                {busy ? (
                                  <Loader2 className="animate-spin" />
                                ) : (
                                  "Dar baixa"
                                )}
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => openEdit(payment)}
                              aria-label="Editar cobrança"
                            >
                              <Pencil />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>

        {totalPages > 1 && (
          <div className="h-12 border-t border-gray-100 flex items-center justify-end px-6 text-sm text-gray-500 gap-3">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="disabled:opacity-40"
              aria-label="Página anterior"
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              Página {page} de {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="disabled:opacity-40"
              aria-label="Próxima página"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {isAdmin && (
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editing ? "Editar cobrança" : "Nova cobrança"}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  Loja
                </label>
                {editing ? (
                  <p className="text-sm text-gray-700">
                    {editing.companyName ?? "-"}
                  </p>
                ) : (
                  <select
                    value={form.companyId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, companyId: e.target.value }))
                    }
                    className={selectClass}
                  >
                    <option value="">Selecione a loja</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.tradeName || c.legalName}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  Valor (R$)
                </label>
                <Input
                  inputMode="decimal"
                  placeholder="0,00"
                  value={form.amount}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, amount: e.target.value }))
                  }
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  Forma de pagamento
                </label>
                <select
                  value={form.paymentMethod}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      paymentMethod: Number(e.target.value),
                    }))
                  }
                  className={selectClass}
                >
                  {Object.entries(PAYMENT_METHODS).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  Data de pagamento (opcional)
                </label>
                <Input
                  type="date"
                  value={form.paymentDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, paymentDate: e.target.value }))
                  }
                />
              </div>

              {!editing && (
                <p className="text-xs text-gray-500">
                  A cobrança é criada com status Pendente.
                </p>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaving}
                className="bg-brand hover:bg-brand-hover text-white"
              >
                {isSaving && <Loader2 className="animate-spin" />}
                Salvar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
