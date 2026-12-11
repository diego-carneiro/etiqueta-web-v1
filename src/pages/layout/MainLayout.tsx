import Sidebar from "@/components/Sidebar";
import Content from "@/components/Content";

/**
 * Layout do painel: ocupa exatamente a altura da janela e não rola como um
 * todo. A sidebar fica sempre com a altura total e quem rola é só a área de
 * conteúdo — assim páginas mais altas que a tela não "cortam" a sidebar.
 */
export default function MainLayout() {
  return (
    <div className="flex h-dvh w-full overflow-hidden">
      <Sidebar />
      <Content />
    </div>
  );
}
