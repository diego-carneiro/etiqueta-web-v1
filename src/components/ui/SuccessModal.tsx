import { useEffect, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";

/**
 * Modal de sucesso com redirecionamento automático, para conclusões de fluxo
 * que mudam o usuário de tela (ex.: cadastro realizado → login).
 * Para confirmações que não interrompem o fluxo, use `feedback.success(...)`
 * (SuccessToast).
 *
 * Identidade visual: ícone em verde sobre o azul elétrico (combinação
 * aprovada pelo manual), título em Oxanium Extra Bold.
 */

interface SuccessModalProps {
  open: boolean;
  title?: string;
  description?: string;
  redirectSeconds?: number;
  onRedirect: () => void;
}

export default function SuccessModal({
  open,
  title = "Cadastro realizado!",
  description = "Você será redirecionado para a tela de login.",
  redirectSeconds = 4,
  onRedirect,
}: SuccessModalProps) {
  const [count, setCount] = useState(redirectSeconds);

  // Mantém sempre a versão mais recente do callback sem reiniciar a contagem.
  const onRedirectRef = useRef(onRedirect);
  useEffect(() => {
    onRedirectRef.current = onRedirect;
  }, [onRedirect]);

  useEffect(() => {
    if (!open) {
      setCount(redirectSeconds);
      return;
    }

    const interval = window.setInterval(() => {
      setCount((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [open, redirectSeconds]);

  useEffect(() => {
    if (open && count === 0) onRedirectRef.current();
  }, [open, count]);

  if (!open) return null;

  const progress = ((redirectSeconds - count) / redirectSeconds) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="success-modal-title"
      aria-describedby="success-modal-description"
      className="fixed inset-0 z-50 flex items-center justify-center"
    >
      <div className="absolute inset-0 bg-brand-black/40 backdrop-blur-sm motion-safe:animate-overlay-in" />

      <div className="relative mx-4 w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl motion-safe:animate-feedback-in">
        <div className="h-1.5 w-full bg-brand-light">
          <div
            className="h-full bg-brand transition-all duration-1000 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex flex-col items-center gap-4 px-8 py-8 text-center">
          <div
            aria-hidden
            className="relative flex items-center justify-center"
          >
            <span className="absolute h-20 w-20 rounded-full bg-brand-light motion-safe:animate-halo" />
            <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-brand shadow-lg shadow-brand/25">
              <CheckCircle2
                className="h-8 w-8 text-brand-green"
                strokeWidth={2.5}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <h2
              id="success-modal-title"
              className="text-xl font-extrabold tracking-tight text-brand-black"
            >
              {title}
            </h2>
            <p
              id="success-modal-description"
              className="text-sm leading-relaxed text-gray-500"
            >
              {description}
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-4 py-1.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand text-xs font-bold leading-none text-white">
              {count}
            </span>
            <span className="text-xs font-medium text-gray-500">
              {count === 1 ? "segundo restante" : "segundos restantes"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
