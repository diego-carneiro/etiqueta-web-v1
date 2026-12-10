import { Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  resolveErrorPresentation,
  type ErrorPresentationInput,
} from "./error-presentation";

/**
 * Estado de erro exibido no lugar do conteúdo quando o carregamento de dados
 * falha (queries). Mesmo vocabulário visual e mesmos textos do ErrorModal,
 * mas sem bloquear a navegação — o usuário pode tentar de novo ali mesmo.
 *
 *   if (isError) return <ErrorState error={error} onRetry={refetch}
 *                         title="Não foi possível carregar os funcionários" />;
 */

interface ErrorStateProps extends ErrorPresentationInput {
  onRetry?: () => void;
  isRetrying?: boolean;
  className?: string;
}

const TONE_BADGE = {
  danger: "bg-destructive/10 text-destructive",
  brand: "bg-brand-light text-brand",
};

export default function ErrorState({
  onRetry,
  isRetrying = false,
  className,
  ...presentationInput
}: ErrorStateProps) {
  const {
    title,
    message,
    details,
    tone,
    icon: Icon,
    status,
  } = resolveErrorPresentation(presentationInput);

  return (
    <div
      role="alert"
      className={cn(
        "mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-2xl bg-white px-6 py-10 text-center shadow-sm",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-14 items-center justify-center rounded-full",
          TONE_BADGE[tone],
        )}
      >
        <Icon className="size-7" strokeWidth={2.25} />
      </span>

      <div className="space-y-1.5">
        <h2 className="font-display text-lg font-extrabold leading-tight text-brand-black">
          {title}
        </h2>
        <p className="text-sm leading-relaxed text-gray-500">{message}</p>
        {details.length > 0 && (
          <ul className="pt-1 text-sm text-gray-500">
            {details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        )}
        {status && (
          <p className="pt-1 text-xs text-gray-400">Código {status}</p>
        )}
      </div>

      {onRetry && (
        <Button
          onClick={() => onRetry()}
          disabled={isRetrying}
          className="h-10 rounded-full bg-brand px-6 font-bold text-white hover:bg-brand-hover"
        >
          {isRetrying ? <Loader2 className="animate-spin" /> : <RotateCw />}
          {isRetrying ? "Tentando..." : "Tentar novamente"}
        </Button>
      )}
    </div>
  );
}
