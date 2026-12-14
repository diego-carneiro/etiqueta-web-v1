import { useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import {
  approveVehicle,
  updateVehicle,
  type Vehicle,
} from "@/api/services/carsService";
import { approveCustomer, type Customer } from "@/api/services/customerService";
import { mutationFeedback } from "@/api/mutationFeedback";
import { recentSearches } from "@/lib/localStore";
import { PLATE_REGEX, carPath, cleanPlate } from "@/lib/usePlateSearch";
import {
  C,
  CheckIcon,
  LockIcon,
  MercosulPlate,
  PILL,
  Pill,
  cardStyle,
  oxanium,
} from "@/components/webloja/ui";

/** CPF só com os 6 dígitos do meio: ***.456.789-** */
const maskCpf = (taxId?: string | null) => {
  const d = (taxId ?? "").replace(/\D/g, "");
  return d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : "—";
};

const CURRENT_YEAR = new Date().getFullYear();

type CarForm = { plate: string; brand: string; model: string; year: string };
type CarErrors = Partial<Record<keyof CarForm, string>>;

const sectionTitle: CSSProperties = {
  fontFamily: oxanium,
  fontWeight: 800,
  fontSize: 16,
  letterSpacing: ".04em",
  margin: 0,
};

const labelStyle: CSSProperties = { fontSize: 13, color: C.suave, fontWeight: 600 };

function ReadOnlyField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
      <span style={labelStyle}>{label}</span>
      <span style={{ fontWeight: 700, fontSize: 15, overflowWrap: "anywhere" }}>
        {children || "—"}
      </span>
    </div>
  );
}

/**
 * Aprovar cliente (Correções V2): passo 1 da Nova etiqueta, só para carro de
 * cliente pendente. Dados do cliente só para consulta; dados do carro podem
 * ser corrigidos. Um clique aprova, sem código; depois aparece "Nova etiqueta".
 */
export default function ApproveCustomer({
  vehicle,
  owner,
}: {
  vehicle: Vehicle;
  owner?: Customer | null;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CarForm>({
    plate: vehicle.licensePlate,
    brand: vehicle.brand ?? "",
    model: vehicle.model ?? "",
    year: vehicle.year ? String(vehicle.year) : "",
  });
  const [errors, setErrors] = useState<CarErrors>({});

  const approve = useMutation({
    mutationFn: async (car: CarForm) => {
      const changed =
        car.plate !== vehicle.licensePlate ||
        car.brand.trim() !== (vehicle.brand ?? "") ||
        car.model.trim() !== (vehicle.model ?? "") ||
        Number(car.year) !== vehicle.year;
      if (changed) {
        await updateVehicle(vehicle.id, {
          licensePlate: car.plate,
          brand: car.brand.trim(),
          model: car.model.trim(),
          year: Number(car.year),
          isMain: vehicle.isMain ?? true,
        });
      }
      const customerId = vehicle.customerId ?? owner?.id;
      if (customerId) await approveCustomer(customerId);
      await approveVehicle(vehicle.id);
    },
    meta: mutationFeedback<void, CarForm>({
      success: {
        title: "Cliente aprovado",
        description:
          "O motorista recebeu a notificação. Agora você já pode fazer a Nova etiqueta.",
      },
      error: { title: "Não foi possível aprovar o cliente" },
    }),
    onSuccess: async (_data, car) => {
      recentSearches.markApproved(vehicle.licensePlate, car.plate);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["vehicleByPlate"] }),
        queryClient.invalidateQueries({ queryKey: ["vehicle"] }),
        queryClient.invalidateQueries({ queryKey: ["customer"] }),
      ]);
      navigate(carPath(car.plate), { replace: true });
    },
  });

  const set = (key: keyof CarForm, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = (): CarErrors => {
    const e: CarErrors = {};
    if (!PLATE_REGEX.test(form.plate)) {
      e.plate = "Placa inválida. Use 3 letras e 4 caracteres, como ABC1D23.";
    }
    if (!form.brand.trim()) e.brand = "Digite o fabricante.";
    if (!form.model.trim()) e.model = "Digite o modelo.";
    const year = Number(form.year);
    if (!year || year < 1950 || year > CURRENT_YEAR + 1) {
      e.year = `Ano entre 1950 e ${CURRENT_YEAR + 1}.`;
    }
    return e;
  };

  const handleApprove = () => {
    const e = validate();
    setErrors(e);
    if (Object.values(e).some(Boolean)) {
      document.querySelector<HTMLElement>('.ap-carro [aria-invalid="true"]')?.focus();
      return;
    }
    approve.mutate(form);
  };

  const carTitle = [vehicle.brand, vehicle.model].filter(Boolean).join(" ");
  const subtitle = [
    [carTitle, vehicle.year].filter(Boolean).join(" · "),
    owner?.name ? `Motorista: ${owner.name}` : null,
    "Cadastro feito no app, ainda sem etiquetas",
  ]
    .filter(Boolean)
    .join(" · ");

  const field = (
    key: keyof CarForm,
    label: string,
    props: { inputMode?: "numeric"; maxLength?: number; plate?: boolean } = {},
  ) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
      <label htmlFor={`ap-${key}`} style={{ fontWeight: 700, fontSize: 13 }}>
        {label}
      </label>
      <input
        id={`ap-${key}`}
        className="wl-campo"
        value={form[key]}
        inputMode={props.inputMode}
        maxLength={props.maxLength}
        autoComplete="off"
        aria-invalid={!!errors[key]}
        aria-describedby={`ap-${key}-msg`}
        onChange={(e) =>
          set(
            key,
            props.plate
              ? cleanPlate(e.target.value)
              : props.inputMode === "numeric"
                ? e.target.value.replace(/\D/g, "").slice(0, 4)
                : e.target.value,
          )
        }
        style={{
          width: "100%",
          ...(props.plate
            ? {
                fontFamily: oxanium,
                fontWeight: 700,
                letterSpacing: ".12em",
                textTransform: "uppercase",
              }
            : {}),
        }}
      />
      <span id={`ap-${key}-msg`} className="cad-msg" role="alert">
        {errors[key] ?? ""}
      </span>
    </div>
  );

  return (
    <>
      <div
        role="note"
        style={{
          display: "flex",
          gap: 12,
          alignItems: "flex-start",
          padding: "14px 18px",
          borderRadius: 14,
          background: "#FFF1E0",
          border: "1px solid #F5C98A",
          color: "#8A4B00",
          fontSize: 14,
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          aria-hidden="true"
          style={{ flexShrink: 0, marginTop: 1 }}
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v6M12 16.5h.01" />
        </svg>
        <span>
          <strong style={{ display: "block", color: "#5C3200" }}>
            Cliente pendente de aprovação
          </strong>
          Confira os dados do cliente. Os dados do carro você pode corrigir antes
          de aprovar. A Nova etiqueta só libera depois da aprovação.
        </span>
      </div>

      <section
        aria-labelledby="ap-tit"
        style={{
          ...cardStyle,
          borderRadius: 24,
          padding: "clamp(20px, 3vw, 32px)",
          display: "flex",
          flexWrap: "wrap",
          gap: 24,
          alignItems: "center",
        }}
      >
        <MercosulPlate plate={vehicle.licensePlate} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
          <span
            style={{
              fontFamily: oxanium,
              fontWeight: 700,
              fontSize: 12,
              letterSpacing: ".2em",
              color: C.azul,
            }}
          >
            NOVA ETIQUETA · PASSO 1
          </span>
          <h1
            id="ap-tit"
            style={{
              margin: 0,
              fontFamily: oxanium,
              fontWeight: 800,
              fontSize: 28,
              letterSpacing: ".04em",
              textTransform: "uppercase",
            }}
          >
            Aprovar cliente
          </h1>
          <span style={{ fontSize: 15, color: C.suave }}>{subtitle}</span>
          <div>
            <Pill {...PILL.alerta}>Cliente pendente</Pill>
          </div>
        </div>
      </section>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
          gap: 16,
        }}
      >
        <section
          aria-labelledby="ap-cli"
          style={{ ...cardStyle, padding: "20px 22px", display: "flex", flexDirection: "column", gap: 16 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
            <h2 id="ap-cli" style={sectionTitle}>
              Cliente
            </h2>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: C.suave }}>
              <LockIcon />
              Só consulta
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px 20px" }}>
            <ReadOnlyField label="Nome">{owner?.name}</ReadOnlyField>
            <ReadOnlyField label="CPF">{maskCpf(owner?.taxId)}</ReadOnlyField>
            <ReadOnlyField label="Celular">{owner?.phoneNumber}</ReadOnlyField>
            <ReadOnlyField label="Cidade">
              {[owner?.address?.city, owner?.address?.state].filter(Boolean).join(" · ")}
            </ReadOnlyField>
          </div>
        </section>

        <section
          aria-labelledby="ap-car"
          className="ap-carro"
          style={{ ...cardStyle, padding: "20px 22px", display: "flex", flexDirection: "column", gap: 16 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
            <h2 id="ap-car" style={sectionTitle}>
              Carro
            </h2>
            <span style={{ fontSize: 13, color: C.azul, fontWeight: 700 }}>
              Pode corrigir
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 16px" }}>
            {field("plate", "Placa", { maxLength: 7, plate: true })}
            {field("brand", "Fabricante", { maxLength: 60 })}
            {field("model", "Modelo", { maxLength: 60 })}
            {field("year", "Ano", { inputMode: "numeric", maxLength: 4 })}
          </div>
        </section>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 20px" }}>
        <button
          type="button"
          className="wl-btn-pri"
          disabled={approve.isPending}
          onClick={handleApprove}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            minHeight: 52,
            padding: "0 26px",
            border: 0,
            borderRadius: 999,
            background: C.azul,
            color: "#FFFFFF",
            fontWeight: 700,
            fontSize: 16,
          }}
        >
          {approve.isPending ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <CheckIcon size={18} strokeWidth={3} />
          )}
          {approve.isPending ? "Aprovando..." : "Aprovar cliente"}
        </button>
        <span style={{ fontSize: 13, color: C.suave, maxWidth: 420 }}>
          Um clique aprova. Sem código. O motorista recebe a notificação
          “Cliente aprovado”, que marca o início do uso.
        </span>
      </div>
    </>
  );
}
