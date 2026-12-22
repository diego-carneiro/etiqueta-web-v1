import { useState } from "react";
import { FlaskConical, RotateCcw, X } from "lucide-react";
import { authStorage } from "@/api/authStorage";
import { resetDb } from "./db";
import { mockInfo } from "./handlers";
import { ADMIN_EMAIL, MAIN_COMPANY_EMAIL, NOT_FOUND_PLATE, PENDING_COMPANY_EMAIL } from "./seed";

/**
 * Selo "MOCK TEST": aba fixa no topo da tela. Ao clicar, mostra como entrar,
 * placas de exemplo e o botão para restaurar os dados fictícios.
 */
export default function MockBadge() {
  const [open, setOpen] = useState(false);
  const plates = open ? mockInfo.samplePlates() : [];

  const handleReset = () => {
    resetDb();
    authStorage.clear();
    window.location.assign("/sign-in");
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] flex justify-center">
      <div className="pointer-events-auto flex flex-col items-center">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          title="Versão de demonstração com dados fictícios"
          className="flex items-center gap-1.5 rounded-b-lg border-x-2 border-b-2 border-brand-black bg-[repeating-linear-gradient(-45deg,#facc15_0_10px,#fde047_10px_20px)] px-3 py-1 font-display text-[11px] font-extrabold uppercase tracking-[0.25em] text-brand-black shadow-md"
        >
          <FlaskConical size={13} strokeWidth={2.5} />
          Mock test
        </button>

        {open && (
          <div className="mt-2 w-[340px] rounded-xl border-2 border-brand-black bg-white p-4 text-left text-xs text-gray-700 shadow-xl">
            <div className="mb-2 flex items-start justify-between gap-2">
              <p className="font-display text-sm font-extrabold uppercase text-brand-black">
                Versão de demonstração
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                className="text-gray-400 hover:text-gray-700"
              >
                <X size={16} />
              </button>
            </div>

            <p>
              Todos os dados são <strong>fictícios</strong> e nada é enviado ao
              servidor. As alterações ficam salvas só neste navegador.
            </p>

            <p className="mt-3 font-semibold text-brand-black">Como entrar</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              <li>
                Loja: qualquer e-mail e senha (ex.: <code>{MAIN_COMPANY_EMAIL}</code>)
              </li>
              <li>
                Cadastro em análise: <code>{PENDING_COMPANY_EMAIL}</code>
              </li>
              <li>
                Admin:{" "}
                <a href="/admin/sign-in" className="font-semibold text-brand underline">
                  /admin/sign-in
                </a>{" "}
                com qualquer senha (ex.: <code>{ADMIN_EMAIL}</code>)
              </li>
            </ul>

            <p className="mt-3 font-semibold text-brand-black">Buscar placa</p>
            <p className="mt-1">
              Com histórico: {plates.map((p) => <code key={p} className="mr-1">{p}</code>)}
            </p>
            <p className="mt-1">
              Qualquer outra placa válida cria um carro fictício.{" "}
              <code>{NOT_FOUND_PLATE}</code> simula "não encontrado". Código de
              recuperação de senha: quaisquer 6 caracteres.
            </p>

            <button
              type="button"
              onClick={handleReset}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-brand-black px-4 py-2 font-semibold text-brand-black hover:bg-yellow-100"
            >
              <RotateCcw size={14} />
              Restaurar dados e sair
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
