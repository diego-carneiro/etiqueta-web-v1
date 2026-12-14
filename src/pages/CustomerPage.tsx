import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { recentSearches } from "@/lib/localStore";
import { carPath, cleanPlate, usePlateSearch } from "@/lib/usePlateSearch";
import { formatTime } from "@/lib/labelInsights";
import {
  C,
  ListMessage,
  PageTitle,
  PILL,
  Pill,
  PlateTag,
  SectionTitle,
  cardStyle,
  oxanium,
} from "@/components/webloja/ui";

/**
 * Buscar placa (Correções V1): placa Mercosul + "Buscas recentes" do dia
 * (até 10, compartilhadas pela loja). Tocar numa busca reabre o carro.
 */
export default function CustomerPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [plate, setPlate] = useState("");
  const [error, setError] = useState("");
  const { search, isSearching } = usePlateSearch();
  const recent = recentSearches.list();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const message = await search(plate);
    if (message) {
      setError(message);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="wl-page">
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <PageTitle>Buscar placa</PageTitle>
        <p style={{ margin: 0, fontSize: 16, color: C.suave }}>
          Digite a placa do carro para ver os dados, os itens vencidos e as
          etiquetas.
        </p>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        style={{
          ...cardStyle,
          borderRadius: 20,
          padding: "24px 28px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "12px 24px",
        }}
      >
        <label
          htmlFor="busca-placa"
          className="placa-merc"
          style={{
            flex: "0 1 380px",
            minWidth: 260,
            order: 1,
            background: "#FFFFFF",
            borderRadius: 16,
            border: `4px solid ${error ? "#D62828" : C.preto}`,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            cursor: "text",
          }}
        >
          <span
            style={{
              background: C.azul,
              color: "#FFFFFF",
              fontFamily: oxanium,
              fontWeight: 700,
              fontSize: 13,
              letterSpacing: ".5em",
              textAlign: "center",
              padding: "5px 0 4px",
              borderBottom: `3px solid ${C.preto}`,
            }}
          >
            BRASIL
          </span>
          <span className="cad-oculto">Placa do carro</span>
          <input
            ref={inputRef}
            id="busca-placa"
            name="placa"
            value={plate}
            placeholder="ABC1D23"
            maxLength={8}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby="busca-msg busca-dica"
            onChange={(e) => {
              setPlate(cleanPlate(e.target.value));
              if (error) setError("");
            }}
            style={{
              border: 0,
              fontFamily: oxanium,
              fontWeight: 800,
              fontSize: 48,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              textAlign: "center",
              color: C.preto,
              padding: "10px 12px 14px",
              minWidth: 0,
              width: "100%",
              background: "transparent",
            }}
          />
        </label>
        <span
          id="busca-dica"
          style={{ order: 4, flexBasis: "100%", fontSize: 14, color: C.suave }}
        >
          Placa Mercosul (ABC1D23) ou antiga (ABC1234).
        </span>
        {error && (
          <span
            id="busca-msg"
            role="alert"
            className="cad-msg"
            style={{ order: 3, flexBasis: "100%", fontSize: 15 }}
          >
            {error}
          </span>
        )}
        <button
          type="submit"
          className="busca-btn"
          disabled={isSearching}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            order: 2,
            padding: "0 44px",
            minHeight: 64,
            border: 0,
            borderRadius: 999,
            background: C.azul,
            color: "#FFFFFF",
            fontFamily: oxanium,
            fontWeight: 700,
            fontSize: 19,
            letterSpacing: ".03em",
            cursor: "pointer",
          }}
        >
          {isSearching ? (
            <Loader2 size={22} className="animate-spin" />
          ) : (
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.4}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          )}
          {isSearching ? "Buscando..." : "Buscar"}
        </button>
      </form>

      <section
        aria-labelledby="rec-tit"
        style={{
          ...cardStyle,
          borderRadius: 20,
          padding: "20px 22px 10px",
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <SectionTitle id="rec-tit">Buscas recentes</SectionTitle>
          <span style={{ fontSize: 13, color: C.suave }}>
            Hoje · últimas 10
          </span>
        </div>
        {recent.length === 0 && (
          <ListMessage>Nenhuma placa buscada hoje.</ListMessage>
        )}
        {recent.map((r) => (
          <Link
            key={r.plate}
            to={carPath(r.plate)}
            className="rec-row"
            style={{
              display: "grid",
              gridTemplateColumns: "auto minmax(0, 1fr) auto",
              alignItems: "center",
              gap: 14,
              padding: "12px 8px",
              borderTop: `1px solid ${C.linhaFina}`,
              color: C.preto,
              textDecoration: "none",
              borderRadius: 10,
            }}
          >
            <PlateTag plate={r.plate} />
            <span
              style={{ display: "flex", flexDirection: "column", minWidth: 0 }}
            >
              <span style={{ fontWeight: 700, fontSize: 15 }}>
                {r.car || "Carro"}
              </span>
              <span style={{ fontSize: 13, color: C.suave }}>
                Buscada às {formatTime(r.searchedAt)}
              </span>
            </span>
            {r.pending ? (
              <Pill {...PILL.alerta}>Cliente pendente</Pill>
            ) : r.labelSaved ? (
              <Pill {...PILL.ok}>Etiqueta salva</Pill>
            ) : (
              <Pill {...PILL.alerta}>Sem etiqueta</Pill>
            )}
          </Link>
        ))}
        <span
          style={{
            fontSize: 13,
            color: C.suave,
            padding: "8px 8px 4px",
            borderTop: `1px solid ${C.linhaFina}`,
          }}
        >
          Chegou outro carro no meio do serviço? Toque na placa para voltar a
          ele.
        </span>
      </section>
    </div>
  );
}
