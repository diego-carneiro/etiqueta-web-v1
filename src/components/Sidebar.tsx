import { useState } from "react";
import {
  Home,
  Users,
  Settings,
  LogOut,
  FileText,
  Search,
  ChevronRight,
  Tag,
  Building2,
  Wallet,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import BrandLogo from "@/components/BrandLogo";
import { authStorage } from "@/api/authStorage";
import { useMyCompany } from "@/api/hooks/useCompanies";
import { loggedUser, storeResponsible } from "@/lib/localStore";

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isAdminDropdownOpen, setIsAdminDropdownOpen] = useState(false);

  const isAdmin = location.pathname.startsWith("/admin");
  const basePath = isAdmin ? "/admin/app" : "/app";

  const queryClient = useQueryClient();
  const { data: company } = useMyCompany();
  const storeName = company?.tradeName || company?.legalName || "Minha loja";
  const storeProfilePath = "/app/store-profile";
  // Nome de quem está logado: responsável da loja (Perfil) ou o usuário do login.
  const loggedName = storeResponsible.get() || loggedUser.get() || storeName;

  const handleLogout = () => {
    authStorage.clear();
    // Descarta os dados em cache para não exibi-los à próxima conta que entrar.
    queryClient.clear();
    navigate(isAdmin ? "/admin/sign-in" : "/sign-in");
  };

  const baseMenuItems = [
    { label: "Painel", icon: Home, path: `${basePath}/dashboard` },
    isAdmin
      ? { label: "Clientes", icon: FileText, path: `${basePath}/customer` }
      : { label: "Buscar placa", icon: Search, path: `${basePath}/customer` },
    ...(isAdmin
      ? []
      : [
          {
            label: "Nova etiqueta",
            icon: Tag,
            path: `${basePath}/customer?next=nova-etiqueta`,
          },
        ]),
    // Loja: mesma ordem do documento (Histórico antes de Funcionários).
    ...(isAdmin
      ? [
          { label: "Funcionários", icon: Users, path: `${basePath}/employees` },
          { label: "Histórico", icon: Settings, path: `${basePath}/logs` },
        ]
      : [
          { label: "Histórico", icon: Settings, path: `${basePath}/logs` },
          { label: "Funcionários", icon: Users, path: `${basePath}/employees` },
        ]),
  ];

  const adminExtraItems = [
    {
      label: "Administrativo",
      icon: Wallet,
      subItems: [
        {
          label: "Lojas",
          icon: Building2,
          path: `${basePath}/companies`,
        },
        { label: "Financeiro", icon: Wallet, path: `${basePath}/finances` },
      ],
    },
  ];

  const reorderedMenu = isAdmin
    ? [baseMenuItems[0], ...adminExtraItems, ...baseMenuItems.slice(1)]
    : [
        ...baseMenuItems,
        { label: "Pagamentos", icon: Wallet, path: `${basePath}/payments` },
      ];

  return (
    // Altura total do layout; se a janela for baixa demais para o menu, a
    // própria sidebar rola (sem afetar o conteúdo).
    <aside className="flex h-full w-64 shrink-0 flex-col overflow-y-auto bg-brand p-6">
      <div className="flex justify-center mb-10 mt-2">
        <BrandLogo className="w-full max-w-48 text-brand-light" />
      </div>

      <h2 className="font-display text-xs text-brand-light/80 font-bold mb-4 uppercase tracking-[0.3em]">
        Menu
      </h2>

      <nav className="flex flex-col gap-2">
        {reorderedMenu.map((item) => {
          if ("subItems" in item) {
            return (
              <div key={item.label}>
                <button
                  onClick={() => setIsAdminDropdownOpen(!isAdminDropdownOpen)}
                  className="flex items-center justify-between w-full px-4 py-2 rounded-lg text-sm text-white/70 hover:text-white hover:bg-white/10 transition-colors duration-150"
                >
                  <div className="flex items-center gap-3">
                    <item.icon size={18} className="text-white" />
                    <span className="font-semibold text-white">
                      {item.label}
                    </span>
                  </div>
                  {isAdminDropdownOpen ? (
                    <ChevronUp size={16} className="text-white" />
                  ) : (
                    <ChevronDown size={16} className="text-white" />
                  )}
                </button>

                {isAdminDropdownOpen && (
                  <div className="ml-9 mt-2 flex flex-col gap-2">
                    {item.subItems.map((sub) => (
                      <Link
                        key={sub.path}
                        to={sub.path}
                        className={`flex items-center gap-3 px-2 py-1.5 rounded-md text-sm transition-colors duration-150 ${
                          location.pathname === sub.path
                            ? "bg-white/15 text-white font-semibold"
                            : "text-white/80 hover:text-white hover:bg-white/10"
                        }`}
                      >
                        <sub.icon size={16} />
                        {sub.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          const isNewLabelItem = item.path.includes("next=nova-etiqueta");
          const isActive = isNewLabelItem
            ? location.pathname === `${basePath}/add-label` ||
              (location.pathname === `${basePath}/customer` &&
                location.search.includes("next=nova-etiqueta"))
            : location.pathname === item.path &&
              !location.search.includes("next=nova-etiqueta");
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`relative flex items-center gap-3 px-4 py-2 rounded-lg text-sm transition-colors duration-150 ${
                isActive
                  ? "bg-white/15 text-white font-semibold"
                  : "text-white/70 hover:text-white hover:bg-white/10"
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-green" />
              )}
              <item.icon
                size={18}
                className={isActive ? "text-white" : "text-white/80"}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {!isAdmin && (
        <Link
          to={storeProfilePath}
          className={`mt-auto mb-3 flex items-center justify-between gap-2 rounded-xl border px-4 py-3 transition-colors duration-150 ${
            location.pathname === storeProfilePath
              ? "border-brand-green bg-white/15"
              : "border-white/20 hover:bg-white/10"
          }`}
        >
          <div className="min-w-0">
            <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-brand-green">
              Loja Fundadora
            </p>
            <p className="mt-1 truncate text-sm font-semibold text-white">
              {storeName}
            </p>
            <p className="mt-0.5 text-xs text-white/70">
              Logado como {loggedName} (gerente)
            </p>
          </div>
          <ChevronRight size={16} className="shrink-0 text-white/80" />
        </Link>
      )}

      <button
        onClick={handleLogout}
        className={`${isAdmin ? "mt-auto " : ""}flex items-center gap-3 px-4 py-2 rounded-lg text-sm text-white/70 hover:text-white hover:bg-white/10 transition-colors duration-150`}
      >
        <LogOut size={18} className="text-white/80" />
        Sair
      </button>
    </aside>
  );
}
