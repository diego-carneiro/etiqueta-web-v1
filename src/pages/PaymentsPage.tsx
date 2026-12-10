import PaymentsView from "@/components/PaymentsView";

/** Pagamentos da loja autenticada (somente leitura; escopo aplicado pelo backend). */
export default function PaymentsPage() {
  return <PaymentsView isAdmin={false} />;
}
