import { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Loader2, Pencil } from "lucide-react";
import { useLabels } from "@/api/hooks/useLabels";
import type { LabelsRecord } from "@/api/services/labelsService";
import ErrorState from "@/components/ErrorState";
import EditLabelDialog from "@/components/EditLabelDialog";

const PAGE_SIZE = 10;
const EDIT_WINDOW_MS = 24 * 60 * 60 * 1000;

const formatDateTime = (dateString: string) =>
  new Date(dateString).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Histórico de etiquetas da loja: filtros e paginação feitos pela API. */
export default function LogsPage() {
  const [employeeNameInput, setEmployeeNameInput] = useState("");
  const [vehiclePlateInput, setVehiclePlateInput] = useState("");
  const [employeeNameFilter, setEmployeeNameFilter] = useState("");
  const [vehiclePlateFilter, setVehiclePlateFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [editingLabel, setEditingLabel] = useState<LabelsRecord | null>(null);

  const {
    data: labelsResponse,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    isRefetching,
  } = useLabels({
    params: {
      employeeName: employeeNameFilter || undefined,
      licensePlate: vehiclePlateFilter || undefined,
    },
    paginationHeaders: { page: currentPage, pageSize: PAGE_SIZE },
  });
  const logs = labelsResponse?.data ?? [];
  const totalPages = labelsResponse?.totalPages ?? 0;
  const totalCount = labelsResponse?.totalCount ?? 0;

  const handleFilter = () => {
    setEmployeeNameFilter(employeeNameInput.trim());
    setVehiclePlateFilter(vehiclePlateInput.trim().toUpperCase());
    setCurrentPage(1);
  };

  // Atalho visual: o backend confirma a janela de 24h ao abrir a edição.
  const isWithinEditWindow = (createdAt: string) =>
    Date.now() - new Date(createdAt).getTime() < EDIT_WINDOW_MS;

  if (isError) {
    return (
      <div className="p-10 bg-brand-light min-h-screen">
        <ErrorState
          error={error}
          title="Não foi possível carregar o histórico"
          onRetry={refetch}
          isRetrying={isRefetching}
        />
      </div>
    );
  }

  return (
    <div className="p-10 bg-brand-light min-h-screen space-y-8">
      <div className="bg-white rounded-xl shadow-sm p-6 flex flex-wrap items-end gap-4 w-fit">
        <div className="flex flex-col">
          <label
            htmlFor="employeeName"
            className="text-gray-600 font-medium mb-1"
          >
            Funcionário
          </label>
          <Input
            id="employeeName"
            placeholder="Nome do funcionário"
            className="bg-white border-none focus:ring-2 focus:ring-brand/40 focus:outline-none"
            value={employeeNameInput}
            onChange={(e) => setEmployeeNameInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleFilter()}
          />
        </div>

        <div className="flex flex-col">
          <label htmlFor="plate" className="text-gray-600 font-medium mb-1">
            Placa do veículo
          </label>
          <Input
            id="plate"
            placeholder="Digite a placa"
            className="bg-white border-none focus:ring-2 focus:ring-brand/40 focus:outline-none"
            value={vehiclePlateInput}
            onChange={(e) => setVehiclePlateInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleFilter()}
          />
        </div>

        <Button
          className="bg-brand text-white hover:bg-brand-hover font-semibold px-6 py-2 rounded-md"
          onClick={handleFilter}
          disabled={isFetching}
        >
          {isFetching ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Carregando...
            </>
          ) : (
            "Buscar"
          )}
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <Table className="w-full">
          <TableHeader>
            <TableRow className="border-b border-gray-200">
              <TableHead className="text-gray-600 font-semibold text-left">
                Funcionário
              </TableHead>
              <TableHead className="text-gray-600 font-semibold text-left">
                Placa do Veículo
              </TableHead>
              <TableHead className="text-gray-600 font-semibold text-left">
                Data e Hora
              </TableHead>
              <TableHead className="text-gray-600 font-semibold text-left">
                Ações
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center py-6 text-gray-400"
                >
                  Carregando histórico...
                </TableCell>
              </TableRow>
            ) : logs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center py-6 text-gray-500"
                >
                  Nenhum registro encontrado
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow
                  key={log.id}
                  className="border-b border-gray-100 hover:bg-brand-light/60 transition-colors text-gray-700"
                >
                  <TableCell className="py-4">{log.employeeName}</TableCell>
                  <TableCell className="py-4">
                    {log.vehicleLicensePlate}
                  </TableCell>
                  <TableCell className="py-4">
                    {formatDateTime(log.createdAt)}
                  </TableCell>
                  <TableCell className="py-4">
                    {isWithinEditWindow(log.createdAt) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingLabel(log)}
                      >
                        <Pencil />
                        Editar
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-end items-center gap-3 text-sm text-gray-500">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
            className="disabled:opacity-40"
            aria-label="Página anterior"
          >
            <ChevronLeft size={16} />
          </button>
          <span>
            Página {currentPage} de {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
            className="disabled:opacity-40"
            aria-label="Próxima página"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {totalCount > 0 && (
        <div className="text-sm text-gray-500 text-center">
          Mostrando {logs.length} de {totalCount} registros
        </div>
      )}

      <EditLabelDialog
        label={editingLabel}
        onOpenChange={(open) => !open && setEditingLabel(null)}
      />
    </div>
  );
}
