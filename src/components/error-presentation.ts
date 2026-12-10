import {
  CircleAlert,
  Hourglass,
  LockKeyhole,
  SearchX,
  ServerCrash,
  ShieldX,
  TimerOff,
  TriangleAlert,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import {
  normalizeError,
  type AppErrorKind,
  type ErrorOverrides,
} from "@/api/errors";
import type { ErrorTone } from "@/lib/feedback";

/**
 * Como cada tipo de erro aparece na interface.
 *
 * Tons (ver ErrorModal):
 * - "danger": algo falhou no sistema (servidor, rede, permissão). Vermelho de
 *   alerta, o mesmo usado nos mockups do manual para sinalizar pendências.
 * - "brand":  o usuário precisa revisar algo (dados inválidos, registro não
 *   encontrado ou duplicado). Azul elétrico, a cor principal da marca.
 */
const KIND_PRESENTATION: Record<
  AppErrorKind,
  { tone: ErrorTone; icon: LucideIcon }
> = {
  network: { tone: "danger", icon: WifiOff },
  timeout: { tone: "danger", icon: TimerOff },
  canceled: { tone: "brand", icon: CircleAlert },
  unauthorized: { tone: "brand", icon: LockKeyhole },
  forbidden: { tone: "danger", icon: ShieldX },
  "not-found": { tone: "brand", icon: SearchX },
  conflict: { tone: "brand", icon: TriangleAlert },
  validation: { tone: "brand", icon: TriangleAlert },
  "rate-limit": { tone: "brand", icon: Hourglass },
  server: { tone: "danger", icon: ServerCrash },
  unknown: { tone: "danger", icon: CircleAlert },
};

export interface ErrorPresentationInput extends ErrorOverrides {
  error?: unknown;
  details?: string[];
  tone?: ErrorTone;
  icon?: LucideIcon;
}

export interface ErrorPresentation {
  title: string;
  message: string;
  details: string[];
  tone: ErrorTone;
  icon: LucideIcon;
  status?: number;
  traceId?: string;
}

/**
 * Resolve o conteúdo exibido para um erro. Aceita tanto erros "particulares"
 * (título e mensagem definidos pela tela) quanto erros "genéricos" vindos da
 * API (`error`), que são normalizados em textos amigáveis.
 */
export function resolveErrorPresentation({
  error,
  details = [],
  tone,
  icon,
  ...overrides
}: ErrorPresentationInput): ErrorPresentation {
  if (error === undefined || error === null) {
    return {
      title: overrides.title ?? "Algo deu errado",
      message: overrides.message ?? "",
      details,
      tone: tone ?? "brand",
      icon: icon ?? TriangleAlert,
    };
  }

  const normalized = normalizeError(error, overrides);
  const presentation = KIND_PRESENTATION[normalized.kind];

  return {
    title: normalized.title,
    message: normalized.message,
    details: [...normalized.details, ...details],
    tone: tone ?? presentation.tone,
    icon: icon ?? presentation.icon,
    status: normalized.status,
    traceId: normalized.traceId,
  };
}
