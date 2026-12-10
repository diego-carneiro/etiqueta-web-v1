import React, { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Search } from "lucide-react";
import { getVehicleByPlate } from "@/api/services/carsService";
import { getCustomerById } from "@/api/services/customerService";
import { feedback } from "@/lib/feedback";
import { buildNewLabelState } from "@/lib/vehicleNav";

const PLATE_OLD = /^[A-Z]{3}[0-9]{4}$/;
const PLATE_MERCOSUL = /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/;

/** Tela "Buscar placa": só a placa Mercosul e o botão Buscar. */
export default function CustomerPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  // Vindo do item "Nova etiqueta" do menu: após a busca, abre a Nova etiqueta.
  const [searchParams] = useSearchParams();
  const goToNewLabel = searchParams.get("next") === "nova-etiqueta";

  const [licensePlate, setLicensePlate] = useState("");
  const [validationError, setValidationError] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async () => {
    const plate = licensePlate.trim();

    if (!plate) {
      setValidationError("Digite a placa do carro.");
      inputRef.current?.focus();
      return;
    }

    if (!PLATE_OLD.test(plate) && !PLATE_MERCOSUL.test(plate)) {
      setValidationError(
        "Placa incompleta ou inválida. Use 3 letras e 4 caracteres, como ABC1D23.",
      );
      inputRef.current?.focus();
      return;
    }

    setValidationError("");
    setIsSearching(true);

    const notFoundMessage = `Nenhum carro encontrado com a placa ${plate}. Confira a placa e tente novamente.`;

    try {
      const vehicle = await queryClient.fetchQuery({
        queryKey: ["vehicleByPlate", plate],
        queryFn: () => getVehicleByPlate(plate),
      });

      if (!vehicle) {
        feedback.error({
          title: "Carro não encontrado",
          message: notFoundMessage,
        });
        return;
      }

      // O nome do dono é complementar: se falhar, a tela do carro abre mesmo assim.
      let owner = "Não disponível";
      if (vehicle.customerId) {
        try {
          const customer = await queryClient.fetchQuery({
            queryKey: ["customer", vehicle.customerId],
            queryFn: () => getCustomerById(vehicle.customerId as string),
          });
          owner = customer?.name ?? owner;
        } catch {
          // mantém "Não disponível"
        }
      }

      if (goToNewLabel) {
        navigate("/app/add-label", { state: buildNewLabelState(vehicle) });
      } else {
        navigate("/app/customer-infos", { state: { vehicle, owner } });
      }
    } catch (error) {
      feedback.error({
        error,
        title: "Não foi possível buscar o carro",
        byStatus: {
          404: { title: "Carro não encontrado", message: notFoundMessage },
        },
        onRetry: handleSearch,
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleSearch();
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-6">
      <div className="w-full max-w-md rounded-2xl bg-white px-8 py-8 shadow-md text-center">
        <h1 className="font-display text-xl font-extrabold uppercase text-brand-black">
          {goToNewLabel ? "Nova etiqueta" : "Buscar placa"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {goToNewLabel
            ? "Digite a placa do carro para criar a etiqueta."
            : "Digite a placa do carro para ver os dados e as etiquetas."}
        </p>

        {/* Placa no padrão Mercosul */}
        <div
          className={`mx-auto mt-6 w-full max-w-xs overflow-hidden rounded-lg border-2 bg-white ${
            validationError ? "border-red-500" : "border-brand-black"
          }`}
        >
          <div className="bg-brand py-0.5 text-[10px] font-bold uppercase tracking-[0.4em] text-white">
            Brasil
          </div>
          <input
            ref={inputRef}
            type="text"
            aria-label="Placa do carro"
            aria-invalid={!!validationError}
            placeholder="ABC1D23"
            maxLength={7}
            autoComplete="off"
            value={licensePlate}
            onChange={(e) => {
              setLicensePlate(
                e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
              );
              if (validationError) setValidationError("");
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent py-3 text-center font-display text-3xl font-extrabold tracking-[0.2em] text-brand-black placeholder:text-gray-300 outline-none"
          />
        </div>

        <p className="mt-3 text-xs text-gray-500">
          Placa Mercosul (ABC1D23) ou antiga (ABC1234).
        </p>

        <div className="min-h-6 mt-2" aria-live="polite">
          {validationError && (
            <p className="text-sm font-semibold text-red-600">
              ! {validationError}
            </p>
          )}
        </div>

        <button
          onClick={handleSearch}
          disabled={isSearching}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
        >
          {isSearching ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Search size={18} />
          )}
          {isSearching ? "Buscando..." : "Buscar"}
        </button>
      </div>
    </div>
  );
}
