import type { CSSProperties, ReactNode } from "react";

/**
 * Peças visuais da Web Loja (Correções V1 – 12/12/2026).
 * Cores e medidas seguem o protótipo aprovado:
 * fundo #F3F8FE · cartões brancos com borda #DCE6F5 · texto secundário #4A5170.
 */

export const C = {
  azul: "#121CFA",
  preto: "#00020E",
  gelo: "#E5F4FF",
  verde: "#5EC667",
  suave: "#4A5170",
  linha: "#DCE6F5",
  linhaFina: "#EDF2FA",
  fundo: "#F3F8FE",
  azulEscuro: "#0A12B8",
} as const;

export const oxanium = "Oxanium, sans-serif";

/** Título de página em Oxanium, caixa alta. */
export function PageTitle({
  children,
  as: Tag = "h1",
  size = 30,
  id,
}: {
  children: ReactNode;
  as?: "h1" | "h2";
  size?: number;
  id?: string;
}) {
  return (
    <Tag
      id={id}
      style={{
        margin: 0,
        fontFamily: oxanium,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: ".04em",
        textTransform: "uppercase",
      }}
    >
      {children}
    </Tag>
  );
}

/** Título de seção (ex.: "Próximas trocas"). */
export function SectionTitle({
  children,
  id,
}: {
  children: ReactNode;
  id?: string;
}) {
  return (
    <h2
      id={id}
      style={{
        margin: 0,
        fontFamily: oxanium,
        fontWeight: 700,
        fontSize: 18,
        letterSpacing: ".04em",
      }}
    >
      {children}
    </h2>
  );
}

export const cardStyle: CSSProperties = {
  background: "#FFFFFF",
  border: `1px solid ${C.linha}`,
  borderRadius: 18,
};

/** Cartão de número (Painel, Faturas, Tela do carro). `dark` = cartão preto de destaque. */
export function StatCard({
  label,
  value,
  hint,
  dark = false,
  valueSize = 36,
  valueColor,
  extra,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  dark?: boolean;
  valueSize?: number;
  valueColor?: string;
  extra?: ReactNode;
}) {
  return (
    <div
      style={{
        ...(dark
          ? { background: C.preto, color: C.gelo, borderRadius: 18 }
          : cardStyle),
        padding: 20,
        display: "flex",
        flexDirection: "column",
        gap: 6,
        minWidth: 0,
      }}
    >
      <span
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: dark ? "rgba(229,244,255,.8)" : C.suave,
        }}
      >
        {label}
      </span>
      <span
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <span
          style={{
            fontFamily: oxanium,
            fontWeight: 800,
            fontSize: valueSize,
            lineHeight: 1.1,
            fontVariantNumeric: "tabular-nums",
            color: valueColor ?? (dark ? C.verde : undefined),
          }}
        >
          {value}
        </span>
        {extra}
      </span>
      {hint && (
        <span
          style={{
            fontSize: 13,
            color: dark ? "rgba(229,244,255,.8)" : C.suave,
          }}
        >
          {hint}
        </span>
      )}
    </div>
  );
}

/** Selo arredondado (situação, prazo, função...). */
export function Pill({
  children,
  bg,
  fg,
  style,
}: {
  children: ReactNode;
  bg: string;
  fg: string;
  style?: CSSProperties;
}) {
  return (
    <span
      style={{
        fontSize: 13,
        fontWeight: 700,
        padding: "5px 10px",
        borderRadius: 999,
        whiteSpace: "nowrap",
        background: bg,
        color: fg,
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        ...style,
      }}
    >
      {children}
    </span>
  );
}

export const PILL = {
  forte: { bg: C.preto, fg: C.gelo },
  leve: { bg: C.gelo, fg: C.azulEscuro },
  neutro: { bg: C.fundo, fg: C.suave },
  ok: { bg: C.preto, fg: C.verde },
  alerta: { bg: "#FFF1E0", fg: "#8A4B00" },
  erro: { bg: "#FDECEC", fg: "#B3141F" },
} as const;

/** Placa pequena com borda (listas). */
export function PlateTag({ plate }: { plate: string }) {
  return (
    <span
      style={{
        fontFamily: oxanium,
        fontWeight: 700,
        fontSize: 14,
        letterSpacing: ".12em",
        border: `2px solid ${C.preto}`,
        borderRadius: 6,
        padding: "3px 8px",
        color: C.preto,
        whiteSpace: "nowrap",
      }}
    >
      {plate}
    </span>
  );
}

/** Placa Mercosul com a faixa azul "BRASIL". */
export function MercosulPlate({
  plate,
  size = "lg",
}: {
  plate: string;
  size?: "lg" | "sm";
}) {
  const lg = size === "lg";
  return (
    <div
      style={{
        width: lg ? 230 : undefined,
        minWidth: lg ? undefined : 120,
        maxWidth: "100%",
        border: `${lg ? 3 : 2}px solid ${C.preto}`,
        borderRadius: lg ? 12 : 8,
        overflow: "hidden",
        background: "#FFFFFF",
        flex: "none",
      }}
    >
      <div
        style={{
          background: C.azul,
          color: "#FFFFFF",
          fontFamily: oxanium,
          fontWeight: 700,
          fontSize: lg ? 10 : 8,
          letterSpacing: ".4em",
          textAlign: "center",
          padding: lg ? "3px 0 2px" : "2px 0 1px",
          borderBottom: lg ? `2px solid ${C.preto}` : undefined,
        }}
      >
        BRASIL
      </div>
      <div
        style={{
          fontFamily: oxanium,
          fontWeight: 800,
          fontSize: lg ? 38 : 18,
          letterSpacing: lg ? ".14em" : ".12em",
          textAlign: "center",
          padding: lg ? "6px 0 8px" : "2px 10px 4px",
          color: C.preto,
        }}
      >
        {plate}
      </div>
    </div>
  );
}

/** Ícone de "check" usado em listas e selos. */
export function CheckIcon({
  size = 14,
  strokeWidth = 3,
}: {
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function LockIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

export function BackArrowIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  );
}

/** Estilo dos botões-chip (seleção única ou múltipla). */
export const chipColors = (selected: boolean) =>
  selected
    ? { borderColor: C.azul, background: C.azul, color: "#FFFFFF" }
    : { borderColor: "#C9D4E6", background: "#FFFFFF", color: C.preto };

/** Linha vazia / carregando dentro de um cartão de lista. */
export function ListMessage({ children }: { children: ReactNode }) {
  return (
    <p
      style={{
        margin: 0,
        padding: "16px 8px",
        borderTop: `1px solid ${C.linhaFina}`,
        fontSize: 14,
        color: C.suave,
      }}
    >
      {children}
    </p>
  );
}
