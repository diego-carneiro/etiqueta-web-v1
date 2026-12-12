import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Building2,
  FileText,
  Wallet,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import BrandLogo from "@/components/BrandLogo";
import { authStorage } from "@/api/authStorage";
import { useMyCompany } from "@/api/hooks/useCompanies";
import { loggedUser, storeResponsible } from "@/lib/localStore";

/** Ícones do menu (traços do protótipo aprovado). */
const ICONS = {
  painel: "M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5",
  buscar: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5",
  historico: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  funcionarios:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  faturas: "M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4",
};

function MenuIcon({ d }: { d: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

type MenuItem = {
  label: string;
  icon: string;
  path: string;
  /** Outras rotas em que o item fica marcado. */
  alsoActive?: string[];
};

const itemStyle = (active: boolean) => ({
  display: "flex",
  alignItems: "center",
  gap: 12,
  minHeight: 44,
  padding: "0 12px",
  borderRadius: 12,
  fontWeight: active ? 700 : 600,
  fontSize: 15,
});

/**
 * Menu lateral (Correções V1): fundo preto #00020E, item ativo verde #5EC667
 * com texto preto. Loja: Painel, Buscar placa, Histórico, Funcionários, Faturas.
 */
export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isAdminDropdownOpen, setIsAdminDropdownOpen] = useState(
    location.pathname.includes("/companies") ||
      location.pathname.includes("/finances"),
  );

  const isAdmin = location.pathname.startsWith("/admin");
  const basePath = isAdmin ? "/admin/app" : "/app";

  const queryClient = useQueryClient();
  const { data: company } = useMyCompany();
  const storeName = company?.tradeName || company?.legalName || "Minha loja";
  const storeProfilePath = "/app/store-profile";
  // Nome de quem está logado: responsável da loja (Perfil) ou o usuário do login.
  const loggedName = storeResponsible.get() || loggedUser.get() || storeName;
  const firstName = loggedName.trim().split(/\s+/)[0];

  const handleLogout = () => {
    authStorage.clear();
    // Descarta os dados em cache para não exibi-los à próxima conta que entrar.
    queryClient.clear();
    navigate(isAdmin ? "/admin/sign-in" : "/sign-in");
  };

  const items: MenuItem[] = isAdmin
    ? [
        { label: "Painel", icon: ICONS.painel, path: `${basePath}/dashboard` },
        { label: "Clientes", icon: ICONS.buscar, path: `${basePath}/customer` },
        {
          label: "Funcionários",
          icon: ICONS.funcionarios,
          path: `${basePath}/employees`,
        },
        { label: "Histórico", icon: ICONS.historico, path: `${basePath}/logs` },
      ]
    : [
        { label: "Painel", icon: ICONS.painel, path: `${basePath}/dashboard` },
        {
          label: "Buscar placa",
          icon: ICONS.buscar,
          path: `${basePath}/customer`,
          alsoActive: [`${basePath}/customer-infos`, `${basePath}/add-label`],
        },
        { label: "Histórico", icon: ICONS.historico, path: `${basePath}/logs` },
        {
          label: "Funcionários",
          icon: ICONS.funcionarios,
          path: `${basePath}/employees`,
        },
        { label: "Faturas", icon: ICONS.faturas, path: `${basePath}/payments` },
      ];

  const adminSubItems = [
    { label: "Lojas", icon: Building2, path: `${basePath}/companies` },
    { label: "Financeiro", icon: Wallet, path: `${basePath}/finances` },
  ];

  const isActive = (item: MenuItem) =>
    location.pathname === item.path ||
    (item.alsoActive ?? []).includes(location.pathname);

  const renderItem = (item: MenuItem) => {
    const active = isActive(item);
    return (
      <Link
        key={item.path}
        to={item.path}
        aria-current={active ? "page" : undefined}
        style={itemStyle(active)}
      >
        <MenuIcon d={item.icon} />
        {item.label}
      </Link>
    );
  };

  const profileActive = location.pathname === storeProfilePath;

  return (
    // Altura total do layout; se a janela for baixa demais para o menu, a
    // própria sidebar rola (sem afetar o conteúdo).
    <aside
      className="wl-menu flex h-full w-[232px] shrink-0 flex-col overflow-y-auto"
      style={{
        background: "#00020E",
        color: "#E5F4FF",
        gap: 32,
        padding: "28px 18px 24px",
      }}
    >
      <Link
        to={`${basePath}/dashboard`}
        aria-label="Etiqueta Digital, painel"
        style={{ display: "block", padding: "4px 10px" }}
      >
        <BrandLogo className="h-[30px] w-auto text-brand-light" />
      </Link>

      <nav
        className="wl-nav"
        aria-label="Menu"
        style={{ display: "flex", flexDirection: "column", gap: 4 }}
      >
        <span
          style={{
            fontFamily: "Oxanium, sans-serif",
            fontWeight: 700,
            fontSize: 11,
            letterSpacing: ".3em",
            color: "rgba(229,244,255,.6)",
            padding: "0 12px 8px",
          }}
        >
          MENU
        </span>

        {isAdmin ? (
          <>
            {renderItem(items[0])}
            <button
              type="button"
              onClick={() => setIsAdminDropdownOpen(!isAdminDropdownOpen)}
              aria-expanded={isAdminDropdownOpen}
              style={{
                ...itemStyle(false),
                justifyContent: "space-between",
                background: "transparent",
                border: 0,
                color: "rgba(229,244,255,.78)",
                cursor: "pointer",
                font: "inherit",
                fontWeight: 600,
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <FileText size={20} />
                Administrativo
              </span>
              {isAdminDropdownOpen ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </button>
            {isAdminDropdownOpen && (
              <div className="ml-6 flex flex-col gap-1">
                {adminSubItems.map((sub) => {
                  const active = location.pathname === sub.path;
                  return (
                    <Link
                      key={sub.path}
                      to={sub.path}
                      aria-current={active ? "page" : undefined}
                      style={{ ...itemStyle(active), minHeight: 40 }}
                    >
                      <sub.icon size={18} />
                      {sub.label}
                    </Link>
                  );
                })}
              </div>
            )}
            {items.slice(1).map(renderItem)}
          </>
        ) : (
          items.map(renderItem)
        )}
      </nav>

      <div
        style={{
          marginTop: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {!isAdmin && (
          <Link
            to={storeProfilePath}
            className="menu-loja"
            aria-current={profileActive ? "page" : undefined}
            aria-label={`Perfil da loja: ${storeName}`}
            style={{
              border: `1px solid ${profileActive ? "#5EC667" : "rgba(229,244,255,.18)"}`,
              borderRadius: 16,
              padding: 14,
              display: "flex",
              flexDirection: "column",
              gap: 6,
              textDecoration: "none",
              color: "#E5F4FF",
              background: profileActive
                ? "rgba(229,244,255,.08)"
                : "transparent",
            }}
          >
            <span
              style={{
                fontFamily: "Oxanium, sans-serif",
                fontWeight: 700,
                fontSize: 11,
                letterSpacing: ".24em",
                color: "#5EC667",
              }}
            >
              LOJA FUNDADORA
            </span>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                fontWeight: 700,
                fontSize: 15,
                minWidth: 0,
              }}
            >
              <span className="truncate">{storeName}</span>
              <ChevronRight size={16} className="shrink-0" />
            </span>
            <span style={{ fontSize: 13, color: "rgba(229,244,255,.75)" }}>
              Logado como {firstName} (gerente)
            </span>
          </Link>
        )}

        <button
          type="button"
          onClick={handleLogout}
          style={{
            ...itemStyle(false),
            background: "transparent",
            border: 0,
            color: "rgba(229,244,255,.78)",
            cursor: "pointer",
            font: "inherit",
            fontWeight: 600,
          }}
        >
          <MenuIcon d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
          Sair
        </button>
      </div>
    </aside>
  );
}
