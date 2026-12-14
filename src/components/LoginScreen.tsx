import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import BrandLogo from "@/components/BrandLogo";
import { useAdminLogin, useCompanyLogin } from "@/api/hooks/useLoginAuth";
import type { LoginResponse } from "@/api/services/loginService";
import { feedback } from "@/lib/feedback";
import { loggedUser } from "@/lib/localStore";
import { authStorage } from "@/api/authStorage";
import { CheckIcon } from "@/components/webloja/ui";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const campo =
  "w-full min-h-[52px] rounded-xl border-[1.5px] border-[#9AA6BF] bg-white px-4 text-base text-[#00020E] outline-none focus:border-[#121CFA] focus:outline-2 focus:outline-offset-1 focus:outline-[#121CFA]";

const BENEFITS = [
  "Cada troca registrada com o nome da sua loja",
  "O app lembra o motorista da próxima troca",
  "Cliente que confia volta",
];

/**
 * Login (Correções V1): à esquerda o lado azul com faixas, logo, frase e
 * benefícios; à direita o formulário branco "Acesse sua loja".
 */
export default function LoginScreen({
  isAdmin = false,
  onWaitingApproval,
}: {
  isAdmin?: boolean;
  onWaitingApproval?: () => void;
}) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const adminLogin = useAdminLogin();
  const companyLogin = useCompanyLogin();
  const loginMutation = isAdmin ? adminLogin : companyLogin;

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      feedback.error({
        title: "Informe seu e-mail",
        message: "Digite o e-mail cadastrado para continuar.",
      });
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      feedback.error({
        title: "E-mail inválido",
        message: "Confira o e-mail digitado. Exemplo: nome@empresa.com.br",
      });
      return;
    }
    if (!password) {
      feedback.error({
        title: "Informe sua senha",
        message: "Digite sua senha para entrar.",
      });
      return;
    }

    loginMutation.mutate(
      { email: email.trim(), password },
      {
        onSuccess: (data: LoginResponse) => {
          if (
            !isAdmin &&
            (data?.approvalStatus === 0 ||
              data?.approvalStatusDescription === "WaitingApproval")
          ) {
            // Cadastro em análise: sem sessão até a UnionX aprovar.
            authStorage.clear();
            onWaitingApproval?.();
            return;
          }
          if (!isAdmin && data?.approvalStatus === 2) {
            authStorage.clear();
            feedback.error({
              title: "Cadastro não aprovado",
              message:
                "O cadastro desta loja não foi aprovado pela UnionX. Fale com o suporte.",
            });
            return;
          }
          if (!isAdmin && data?.id) {
            authStorage.setCompanyId(data.id);
          } else if (isAdmin) {
            // Sessão de admin não tem loja: evita herdar a de um login anterior.
            authStorage.clearCompanyId();
          }
          loggedUser.set(data?.username ?? "");
          feedback.success({
            title: data?.username
              ? `Boas-vindas, ${data.username}!`
              : "Login realizado",
            description: "Você entrou na sua conta com sucesso.",
          });
          navigate(isAdmin ? "/admin/app/dashboard" : "/app/dashboard");
        },
        // Erros são exibidos pelo ErrorModal global (ver useLoginAuth).
      },
    );
  };

  return (
    <div
      className="flex min-h-dvh flex-wrap bg-white text-[#00020E]"
      style={{ fontFamily: "Manrope, system-ui, sans-serif" }}
    >
      <section
        aria-label="Etiqueta Digital"
        className="login-faixas relative flex min-w-0 flex-col justify-between overflow-hidden"
        style={{
          flex: "1 1 420px",
          background: "#121CFA",
          color: "#FFFFFF",
          padding: "clamp(28px, 5vw, 64px)",
          gap: 40,
        }}
      >
        <BrandLogo className="relative h-[58px] w-auto self-start text-brand-light" />
        <div
          className="relative flex flex-col"
          style={{ gap: 20, maxWidth: 520 }}
        >
          <h1
            style={{
              margin: 0,
              fontFamily: "Oxanium, sans-serif",
              fontWeight: 800,
              fontSize: "clamp(32px, 4vw, 48px)",
              lineHeight: 1.02,
              letterSpacing: ".04em",
              textTransform: "uppercase",
            }}
          >
            {isAdmin
              ? "Painel administrativo UnionX."
              : "Prove que sua loja é de confiança."}
          </h1>
          <ul
            className="m-0 flex list-none flex-col p-0"
            style={{ gap: 12, fontSize: 16, color: "#E5F4FF" }}
          >
            {BENEFITS.map((text) => (
              <li key={text} className="flex items-center" style={{ gap: 12 }}>
                <span
                  className="grid flex-none place-items-center rounded-full"
                  style={{
                    width: 26,
                    height: 26,
                    background: "#E5F4FF",
                    color: "#121CFA",
                  }}
                >
                  <CheckIcon />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <span className="relative" style={{ fontSize: 13, color: "#E5F4FF" }}>
          Um produto UnionX
        </span>
      </section>

      <section
        aria-labelledby="entrar-tit"
        className="flex min-w-0 items-center justify-center"
        style={{ flex: "1 1 420px", padding: "clamp(28px, 5vw, 64px)" }}
      >
        <form
          onSubmit={handleLogin}
          noValidate
          className="flex w-full flex-col"
          style={{ maxWidth: 400, gap: 18 }}
        >
          <div className="flex flex-col" style={{ gap: 6 }}>
            <h2
              id="entrar-tit"
              style={{
                margin: 0,
                fontFamily: "Oxanium, sans-serif",
                fontWeight: 800,
                fontSize: 28,
                letterSpacing: ".04em",
                textTransform: "uppercase",
              }}
            >
              {isAdmin ? "Acesso administrativo" : "Acesse sua loja"}
            </h2>
            <span style={{ fontSize: 15, color: "#4A5170" }}>
              {isAdmin
                ? "Entre com sua conta de administrador."
                : "Use o e-mail cadastrado no Etiqueta Digital."}
            </span>
          </div>

          <div className="flex flex-col" style={{ gap: 6 }}>
            <label htmlFor="email" style={{ fontWeight: 700, fontSize: 14 }}>
              E-mail
            </label>
            <input
              id="email"
              type="email"
              className={campo}
              autoComplete="email"
              placeholder="voce@sualoja.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="flex flex-col" style={{ gap: 6 }}>
            <div className="flex items-baseline justify-between" style={{ gap: 12 }}>
              <label htmlFor="senha" style={{ fontWeight: 700, fontSize: 14 }}>
                Senha
              </label>
              {/* A API não tem recuperação de senha para Admin. */}
              {!isAdmin && (
                <Link
                  to="/recover-password"
                  className="text-[#121CFA] hover:text-[#00020E]"
                  style={{ fontSize: 14, fontWeight: 700 }}
                >
                  Esqueci a senha
                </Link>
              )}
            </div>
            <div className="relative">
              <input
                id="senha"
                type={showPassword ? "text" : "password"}
                className={campo}
                style={{ paddingRight: 56 }}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Esconder senha" : "Mostrar senha"}
                className="absolute grid place-items-center rounded-[10px] border-0 bg-transparent text-[#4A5170]"
                style={{ right: 4, top: 4, width: 44, height: 44, cursor: "pointer" }}
              >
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
                  <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="inline-flex items-center justify-center rounded-full border-0 bg-[#121CFA] text-white hover:brightness-110 disabled:opacity-60"
            style={{ minHeight: 52, fontWeight: 700, fontSize: 16, cursor: "pointer" }}
          >
            {loginMutation.isPending ? "Entrando..." : "Entrar"}
          </button>

          {!isAdmin && (
            <>
              <div
                className="flex items-center"
                style={{ gap: 12, color: "#4A5170", fontSize: 13 }}
              >
                <span style={{ flex: 1, height: 1, background: "#DCE6F5" }} />
                ou
                <span style={{ flex: 1, height: 1, background: "#DCE6F5" }} />
              </div>
              <Link
                to="/sign-up"
                className="inline-flex items-center justify-center rounded-full text-[#00020E] no-underline hover:brightness-110"
                style={{
                  minHeight: 52,
                  border: "1.5px solid #00020E",
                  fontWeight: 700,
                  fontSize: 16,
                }}
              >
                Cadastrar minha loja
              </Link>
            </>
          )}
        </form>
      </section>
    </div>
  );
}
