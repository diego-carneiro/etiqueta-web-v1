/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Plus } from "lucide-react";
import { maintenanceServiceLabel } from "@/lib/maintenanceServices";
import { buildNewLabelState } from "@/lib/vehicleNav";

export default function CustomerInfos() {
  const navigate = useNavigate();
  const location = useLocation();
  const { vehicle, owner } = location.state || {};

  const formatInteger = (value: number | null | undefined) => {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return "-";
    }

    return Math.trunc(value);
  };

  if (!vehicle) {
    return (
      <div className="flex items-center justify-center min-h-full bg-brand-light">
        <p className="text-gray-600">Nenhum dado encontrado.</p>
      </div>
    );
  }

  return (
    <div className="min-h-full w-full p-6">
      <div className="mb-4 flex justify-end">
        <Button
          variant="ghost"
          onClick={() => navigate("/app/customer")}
          className="flex items-center gap-2"
        >
          <ArrowLeft size={18} />
          Voltar
        </Button>
      </div>

      <Card className="w-full shadow-none rounded-none border-none">
        <CardContent className="space-y-6 px-2 py-4 md:px-6">
          <h1 className="text-2xl font-extrabold text-brand text-center">
            Informações do Veículo
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-gray-700">
            <p>
              <span className="font-semibold">Proprietário:</span> {owner}
            </p>
            <p>
              <span className="font-semibold">Placa:</span>{" "}
              {vehicle.licensePlate}
            </p>
            <p>
              <span className="font-semibold">Marca:</span> {vehicle.brand}
            </p>
            <p>
              <span className="font-semibold">Modelo:</span> {vehicle.model}
            </p>
            <p>
              <span className="font-semibold">Ano:</span> {vehicle.year}
            </p>
            <p>
              <span className="font-semibold">KM Atual:</span>{" "}
              {vehicle.currentMileage}
            </p>
            <p>
              <span className="font-semibold">Status:</span>{" "}
              {vehicle.approvalStatusDescription}
            </p>
            <p>
              <span className="font-semibold">Principal:</span>{" "}
              {vehicle.isMain ? "Sim" : "Não"}
            </p>
            <p>
              <span className="font-semibold">Criado em:</span>{" "}
              {new Date(vehicle.createdAt).toLocaleDateString()}
            </p>
            <p>
              <span className="font-semibold">Última Avaliação:</span>{" "}
              {new Date(vehicle.lastEvaluationDate).toLocaleDateString()}
            </p>
            <p>
              <span className="font-semibold">KM na Última Avaliação:</span>{" "}
              {formatInteger(vehicle.lastEvaluationMileage)}
            </p>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center justify-between mt-6 mb-2">
              <h2 className="text-lg font-bold text-brand-black">
                Itens Aplicados
              </h2>
              <Button
                onClick={() =>
                  navigate("/app/add-label", {
                    state: buildNewLabelState(vehicle),
                  })
                }
                className="flex items-center gap-2 bg-brand hover:bg-brand-hover text-white"
              >
                <Plus size={16} />
                Nova etiqueta
              </Button>
            </div>

            {!(vehicle.labels?.length > 0) && (
              <p className="text-sm text-gray-500">
                Nenhum item aplicado neste veículo ainda.
              </p>
            )}

            {vehicle.labels?.length > 0 && (
              <div className="overflow-y-auto pr-2 space-y-4 max-h-[40vh]">
                {vehicle.labels.map((label: any, idx: number) => (
                  <Card
                    key={idx}
                    className="border border-gray-200 shadow-sm rounded-xl"
                  >
                    <CardContent className="p-4 space-y-2">
                      <p>
                        <span className="font-semibold">Funcionário:</span>{" "}
                        {label.employeeName}
                      </p>
                      <p>
                        <span className="font-semibold">Criado em:</span>{" "}
                        {new Date(label.createdAt).toLocaleDateString()}
                      </p>
                      <p>
                        <span className="font-semibold">KM:</span>{" "}
                        {label.mileage}
                      </p>

                      {label.itemsApplied?.length > 0 && (
                        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                          {label.itemsApplied.map((item: any, i: number) => (
                            <div
                              key={i}
                              className="p-3 border rounded-lg bg-gray-50"
                            >
                              <p>
                                <span className="font-semibold">Serviço:</span>{" "}
                                {maintenanceServiceLabel(
                                  item.providedServiceId,
                                  item.maintenanceTypeName ??
                                    item.typeDescription,
                                )}
                              </p>
                              <p>
                                <span className="font-semibold">Marca:</span>{" "}
                                {item.brand}
                              </p>
                              {item.packageType && (
                                <p>
                                  <span className="font-semibold">
                                    Embalagem:
                                  </span>{" "}
                                  {item.packageType}
                                </p>
                              )}
                              {(item.composition || item.viscosity) && (
                                <p>
                                  <span className="font-semibold">
                                    Composição / viscosidade:
                                  </span>{" "}
                                  {[item.composition, item.viscosity]
                                    .filter(Boolean)
                                    .join(" · ")}
                                </p>
                              )}
                              <p>
                                <span className="font-semibold">
                                  Especificação:
                                </span>{" "}
                                {item.specification}
                              </p>
                              <p>
                                <span className="font-semibold">
                                  Próxima Troca (KM):
                                </span>{" "}
                                {item.nextChangeInKm}
                              </p>
                              <p>
                                <span className="font-semibold">
                                  Próxima Troca (Data):
                                </span>{" "}
                                {new Date(
                                  item.nextChangeDate,
                                ).toLocaleDateString()}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
