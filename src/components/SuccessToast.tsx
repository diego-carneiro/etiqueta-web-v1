import { Check, X } from "lucide-react";
import type { SuccessFeedbackItem } from "@/lib/feedback";

/**
 * Notificações de sucesso (toasts).
 *
 * Confirmam, sem interromper o fluxo, que uma ação do usuário foi concluída
 * (respostas 2xx de cadastros, edições, remoções, aprovações...). Somem
 * sozinhas após alguns segundos; o tempo pausa com o mouse sobre a
 * notificação ou com o foco do teclado dentro dela.
 *
 * Use `feedback.success({ title, description })` (src/lib/feedback.ts) — o
 * <FeedbackHost /> renderiza o <SuccessToaster />.
 *
 * Identidade visual (docs/Etiqueta_Digital_Manual_v1.pdf):
 * - Fundo em preto profundo (#00020E) com o verde de apoio (#5EC667) como
 *   destaque pontual e ícone em preto — o manual proíbe verde sobre branco.
 * - Nenhum azul sobre o preto (também proibido pelo manual).
 * - Título em Oxanium Bold, texto em Manrope.
 */

interface SuccessToastProps {
  toast: SuccessFeedbackItem;
  onDismiss: (id: number) => void;
}

export function SuccessToast({ toast, onDismiss }: SuccessToastProps) {
  const { id, title, description, duration } = toast;

  return (
    <li className="group pointer-events-auto relative overflow-hidden rounded-2xl bg-brand-black py-4 pl-4 pr-12 text-white shadow-2xl shadow-brand-black/30 motion-safe:animate-toast-in">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-green text-brand-black"
        >
          <Check className="size-5" strokeWidth={3} />
        </span>
        <div className="min-w-0 pt-0.5">
          <p className="font-display text-[15px] font-bold leading-snug text-white">
            {title}
          </p>
          {description && (
            <p className="mt-0.5 text-sm leading-relaxed text-brand-light/75">
              {description}
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label="Fechar notificação"
        className="absolute right-2.5 top-2.5 flex size-8 items-center justify-center rounded-full text-brand-light/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green"
      >
        <X className="size-4" />
      </button>

      {/* A própria animação da barra controla o tempo de exibição: ao terminar,
          a notificação é removida; ao pausar (hover/foco), o tempo também pausa. */}
      <span
        aria-hidden
        style={{ animationDuration: `${duration}ms` }}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) onDismiss(id);
        }}
        className="absolute inset-x-0 bottom-0 h-1 origin-left animate-toast-progress bg-brand-green group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused]"
      />
    </li>
  );
}

interface SuccessToasterProps {
  toasts: SuccessFeedbackItem[];
  onDismiss: (id: number) => void;
}

export function SuccessToaster({ toasts, onDismiss }: SuccessToasterProps) {
  return (
    <ol
      aria-live="polite"
      aria-label="Notificações"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col gap-3 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[380px]"
    >
      {toasts.map((toast) => (
        <SuccessToast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </ol>
  );
}
