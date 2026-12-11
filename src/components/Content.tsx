import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";

/**
 * Área de conteúdo do painel e único contêiner com rolagem.
 *
 * As páginas internas devem usar `min-h-full` (e não `min-h-screen`/
 * `h-screen`) para preencher a altura disponível sem gerar rolagem extra.
 */
export default function Content() {
  const scrollRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  // Como a rolagem não é mais da janela, volta ao topo ao trocar de página.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <main
      ref={scrollRef}
      className="h-full min-w-0 flex-1 overflow-y-auto bg-brand-light"
    >
      <Outlet />
    </main>
  );
}
