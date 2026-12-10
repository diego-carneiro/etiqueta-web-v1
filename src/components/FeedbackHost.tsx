import ErrorModal from "@/components/ErrorModal";
import { SuccessToaster } from "@/components/SuccessToast";
import {
  feedback,
  useFeedbackState,
  type ErrorFeedbackItem,
} from "@/lib/feedback";

/**
 * Ponto único de exibição do feedback global. Montado uma vez em main.tsx,
 * fora do roteador, para que avisos sobrevivam à troca de página (ex.:
 * "Funcionário cadastrado" continua visível após voltar para a listagem).
 *
 * Erros são exibidos um por vez, em fila; sucessos aparecem empilhados.
 */
export default function FeedbackHost() {
  const { errors, toasts } = useFeedbackState();

  return (
    <>
      {errors[0] && <QueuedErrorModal item={errors[0]} />}
      <SuccessToaster toasts={toasts} onDismiss={feedback.dismissToast} />
    </>
  );
}

function QueuedErrorModal({ item }: { item: ErrorFeedbackItem }) {
  const { id, ...errorProps } = item;

  return (
    <ErrorModal
      // A `key` remonta o modal para cada erro da fila, reiniciando a animação.
      key={id}
      {...errorProps}
      open
      onOpenChange={(open) => {
        if (!open) feedback.dismissError(id);
      }}
    />
  );
}
