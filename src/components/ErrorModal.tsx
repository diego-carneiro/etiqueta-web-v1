import { RotateCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { ErrorTone } from "@/lib/feedback";
import {
  resolveErrorPresentation,
  type ErrorPresentationInput,
} from "./error-presentation";

/**
 * Modal de erro da aplicação.
 *
 * Atende dois cenários:
 * - Erros particulares, definidos pela tela:
 *     <ErrorModal open title="Campos obrigatórios" message="..." />
 * - Erros genéricos vindos da API (4xx, 5xx, rede, timeout):
 *     <ErrorModal open error={axiosError} title="Não foi possível salvar" />
 *   O erro é normalizado em textos amigáveis (ver `src/api/errors.ts`), com
 *   lista de erros de validação e código de protocolo quando a API os envia.
 *
 * Na maior parte dos casos não é preciso renderizá-lo diretamente: use
 * `feedback.error(...)` (src/lib/feedback.ts), que o exibe via <FeedbackHost />.
 *
 * Identidade visual (docs/Etiqueta_Digital_Manual_v1.pdf): título em Oxanium
 * Extra Bold, texto em Manrope, ação principal em azul elétrico sobre branco.
 */

export interface ErrorModalProps extends ErrorPresentationInput {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Exibe o botão "Tentar novamente", que fecha o modal e chama a função. */
  onRetry?: () => void;
  /** Texto do botão principal. Padrão: "Entendi". */
  closeLabel?: string;
}

const TONE_STYLES: Record<
  ErrorTone,
  { bar: string; halo: string; badge: string }
> = {
  danger: {
    bar: "bg-destructive",
    halo: "bg-destructive/10",
    badge: "bg-destructive text-white shadow-destructive/25",
  },
  brand: {
    bar: "bg-brand",
    halo: "bg-brand-light",
    badge: "bg-brand text-white shadow-brand/25",
  },
};

export default function ErrorModal({
  open,
  onOpenChange,
  onRetry,
  closeLabel = "Entendi",
  ...presentationInput
}: ErrorModalProps) {
  const {
    title,
    message,
    details,
    tone,
    icon: Icon,
    status,
    traceId,
  } = resolveErrorPresentation(presentationInput);
  const styles = TONE_STYLES[tone];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md gap-0 overflow-hidden rounded-2xl border-none p-0 shadow-2xl shadow-brand-black/20 sm:rounded-2xl motion-safe:animate-feedback-in">
        <div aria-hidden className={cn("h-1.5 w-full", styles.bar)} />

        <div className="flex flex-col items-center gap-4 px-6 pt-8 text-center sm:px-8">
          <div
            aria-hidden
            className="relative flex items-center justify-center"
          >
            <span
              className={cn(
                "absolute size-20 rounded-full motion-safe:animate-halo",
                styles.halo,
              )}
            />
            <span
              className={cn(
                "relative flex size-16 items-center justify-center rounded-full shadow-lg",
                styles.badge,
              )}
            >
              <Icon className="size-8" strokeWidth={2.25} />
            </span>
          </div>

          <div className="space-y-1.5">
            <DialogTitle className="font-display text-xl font-extrabold leading-tight tracking-tight text-brand-black">
              {title}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-gray-500">
              {message}
            </DialogDescription>
          </div>

          {details.length > 0 && (
            <ul className="max-h-40 w-full space-y-1.5 overflow-y-auto rounded-xl bg-brand-light/70 px-4 py-3 text-left text-sm text-brand-black">
              {details.map((detail) => (
                <li key={detail} className="flex gap-2.5">
                  <span
                    aria-hidden
                    className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand"
                  />
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          )}

          {(status || traceId) && (
            <p className="text-xs text-gray-400">
              {status && <span>Código {status}</span>}
              {status && traceId && <span aria-hidden> · </span>}
              {traceId && (
                <span>
                  Protocolo{" "}
                  <span className="select-all break-all font-mono">
                    {traceId}
                  </span>
                </span>
              )}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 px-6 pb-7 pt-6 sm:flex-row sm:justify-center sm:px-8">
          {onRetry && (
            <Button
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                onRetry();
              }}
              className="h-10 rounded-full border-brand/20 px-6 font-bold text-brand hover:bg-brand-light hover:text-brand"
            >
              <RotateCw />
              Tentar novamente
            </Button>
          )}
          <Button
            onClick={() => onOpenChange(false)}
            className="h-10 min-w-36 rounded-full bg-brand px-6 font-bold text-white hover:bg-brand-hover"
          >
            {closeLabel}
          </Button>
        </div>

        <DialogClose
          aria-label="Fechar"
          className="absolute right-3 top-4 flex size-9 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-brand-light hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <X className="size-5" />
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
