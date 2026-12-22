import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useLocation } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmailInput } from "@/components/ui/input/email-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff } from "lucide-react";
import { useCompanyLogin, useAdminLogin } from "@/api/hooks/useLoginAuth";
import {
  useConfirmPasswordRecovery,
  useRequestPasswordRecovery,
} from "@/api/hooks/usePasswordRecovery";
import type { LoginResponse } from "@/api/services/loginService";
import { feedback } from "@/lib/feedback";
import { loggedUser } from "@/lib/localStore";
import { authStorage } from "@/api/authStorage";
import WaitingApproval from "./WaitingApproval";
import BrandLogo from "./BrandLogo";

/** Dados levados entre as telas de recuperação de senha. */
type RecoveryState = { email?: string; code?: string };

// O backend gera códigos com 6 caracteres (A-Z sem I/O, 2-9).
const RECOVERY_CODE_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;

type UserFormsProps = {
  selector: "sign-in" | "recoverPassword" | "recoverCode" | "redefinePassword";
  onWaitingApproval?: () => void;
};

export default function UserForms({
  selector,
  onWaitingApproval,
}: UserFormsProps) {
  const inputBaseClassName =
    "bg-white text-brand-black placeholder:text-gray-500 border-none focus:ring-2 focus:ring-brand-green focus:outline-none";
  const iconInputClassName = `${inputBaseClassName} pr-10`;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isWaitingApproval, setIsWaitingApproval] = useState(false);
  const [isEmailValid, setIsEmailValid] = useState(true);

  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const recoveryState = (state ?? {}) as RecoveryState;

  const isAdmin = pathname.startsWith("/admin");

  const adminLogin = useAdminLogin();
  const companyLogin = useCompanyLogin();
  const loginMutation = isAdmin ? adminLogin : companyLogin;

  const requestRecovery = useRequestPasswordRecovery();
  const confirmRecovery = useConfirmPasswordRecovery();
  const [resendIn, setResendIn] = useState(
    selector === "recoverCode" ? RESEND_COOLDOWN_SECONDS : 0,
  );

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  // As etapas 2 e 3 dependem do e-mail (e do código) informados antes.
  if (
    (selector === "recoverCode" && !recoveryState.email) ||
    (selector === "redefinePassword" &&
      (!recoveryState.email || !recoveryState.code))
  ) {
    return <Navigate to="/recover-password" replace />;
  }

  if (isWaitingApproval) {
    return <WaitingApproval onBack={() => setIsWaitingApproval(false)} />;
  }

  /** Valida o e-mail antes de enviar; avisa o usuário em vez de falhar em silêncio. */
  const validateEmail = (): boolean => {
    if (!email.trim()) {
      feedback.error({
        title: "Informe seu e-mail",
        message: "Digite o e-mail cadastrado para continuar.",
      });
      return false;
    }

    if (!isEmailValid) {
      feedback.error({
        title: "E-mail inválido",
        message: "Confira o e-mail digitado. Exemplo: nome@empresa.com.br",
      });
      return false;
    }

    return true;
  };

  const handleRequestRecovery = () => {
    if (!validateEmail()) return;

    requestRecovery.mutate(email, {
      onSuccess: () =>
        navigate("/recover-code", { state: { email: email.trim() } }),
    });
  };

  const handleResendCode = () => {
    if (!recoveryState.email || resendIn > 0) return;
    requestRecovery.mutate(recoveryState.email, {
      onSuccess: () => setResendIn(RESEND_COOLDOWN_SECONDS),
    });
  };

  const handleCodeAdvance = () => {
    const normalized = code.replace(/\s+/g, "").toUpperCase();
    if (normalized.length !== RECOVERY_CODE_LENGTH) {
      feedback.error({
        title: "Código inválido",
        message: `O código enviado por e-mail tem ${RECOVERY_CODE_LENGTH} caracteres.`,
      });
      return;
    }
    // A API valida o código só na troca de senha (não há endpoint de verificação).
    navigate("/redefine-password", {
      state: { email: recoveryState.email, code: normalized },
    });
  };

  const handleRedefinePassword = () => {
    if (!password || !confirmPassword) {
      feedback.error({
        title: "Campos obrigatórios",
        message: "Preencha a nova senha e a confirmação.",
      });
      return;
    }

    if (password !== confirmPassword) {
      feedback.error({
        title: "Senhas não conferem",
        message:
          "As senhas digitadas não são iguais. Verifique e tente novamente.",
      });
      return;
    }

    confirmRecovery.mutate(
      {
        email: recoveryState.email as string,
        code: recoveryState.code as string,
        newPassword: password,
      },
      { onSuccess: () => navigate("/sign-in", { replace: true }) },
    );
  };

  const handleLogin = () => {
    if (!validateEmail()) return;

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
      className={`relative h-screen flex items-center justify-center ${
        selector === "sign-in" ? "bg-login-stripes" : "bg-brand"
      }`}
    >
      {selector === "sign-in" && (
        <div className="absolute top-8 left-1/2 -translate-x-1/2 flex items-center justify-center mb-72">
          <BrandLogo variant="symbol" className="w-38 text-brand-light" />
        </div>
      )}

      <div className="w-full max-w-[420px] px-6">
        {selector === "sign-in" && (
          <Card className="bg-transparent border-none shadow-none">
            <CardContent className="flex flex-col gap-4 p-0">
              <p className="font-display text-white mt-30 mb-6 text-center text-xl font-bold">
                {isAdmin
                  ? "Entre com sua conta de administrador"
                  : "Acesse sua loja"}
              </p>
              <div>
                <Label htmlFor="email" className="text-white mb-2">
                  E-mail
                </Label>
                <EmailInput
                  placeholder="Digite seu e-mail"
                  value={email}
                  onChange={setEmail}
                  onValidityChange={setIsEmailValid}
                  className={`${inputBaseClassName} mt-0`}
                  required
                />
              </div>

              <div>
                <Label htmlFor="password" className="text-white mb-2">
                  Senha
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Digite sua senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={iconInputClassName}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <Button
                onClick={handleLogin}
                disabled={loginMutation.isPending}
                className="bg-brand-green hover:bg-brand-green-hover text-brand-black font-bold rounded-full mt-2"
              >
                {loginMutation.isPending ? "Entrando..." : "Entrar"}
              </Button>

              {!isAdmin && (
                <Button
                  onClick={() => navigate("/sign-up")}
                  className="bg-transparent border-2 border-brand-light text-brand-light hover:bg-white/10 font-bold rounded-full"
                >
                  Cadastrar
                </Button>
              )}

              {/* A API não tem recuperação de senha para Admin. */}
              {!isAdmin && (
                <div className="text-center mt-1 font-bold">
                  <Link
                    to="/recover-password"
                    className="text-white text-sm hover:underline"
                  >
                    Esqueceu a senha?
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {selector === "recoverPassword" && (
          <Card className="bg-transparent border-none shadow-none">
            <CardContent className="flex flex-col gap-4 p-0">
              <p className="text-center text-white text-sm">
                Insira o e-mail utilizado para acessar a conta
              </p>
              <div>
                <Label htmlFor="email" className="text-white mb-2">
                  E-mail
                </Label>
                <EmailInput
                  placeholder="Digite seu e-mail"
                  value={email}
                  onChange={setEmail}
                  onValidityChange={setIsEmailValid}
                  className={`${inputBaseClassName} mt-0`}
                  required
                />
              </div>
              <Button
                onClick={handleRequestRecovery}
                disabled={requestRecovery.isPending}
                className="bg-brand-green hover:bg-brand-green-hover text-brand-black font-bold rounded-full"
              >
                {requestRecovery.isPending ? "Enviando..." : "Recuperar"}
              </Button>
              <Button
                onClick={() => navigate("/sign-in")}
                className="bg-transparent border-2 border-brand-light text-brand-light hover:bg-white/10 font-bold rounded-full"
              >
                Voltar para o login
              </Button>
            </CardContent>
          </Card>
        )}

        {selector === "recoverCode" && (
          <Card className="bg-transparent border-none shadow-none">
            <CardContent className="flex flex-col gap-4 p-0">
              <p className="text-center text-white text-sm">
                Insira o código de {RECOVERY_CODE_LENGTH} caracteres enviado
                para <strong>{recoveryState.email}</strong>. Ele vale por 30
                minutos.
              </p>
              <div>
                <Label htmlFor="code" className="text-white mb-2">
                  Código
                </Label>
                <Input
                  id="code"
                  type="text"
                  placeholder="Ex.: GXU6DU"
                  autoComplete="one-time-code"
                  maxLength={RECOVERY_CODE_LENGTH + 4}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className={`${inputBaseClassName} tracking-widest`}
                />
              </div>
              <Button
                onClick={handleCodeAdvance}
                className="bg-brand-green hover:bg-brand-green-hover text-brand-black font-bold rounded-full"
              >
                Avançar
              </Button>
              <Button
                onClick={handleResendCode}
                disabled={resendIn > 0 || requestRecovery.isPending}
                className="bg-transparent border-2 border-brand-light text-brand-light hover:bg-white/10 font-bold rounded-full disabled:opacity-50"
              >
                {resendIn > 0
                  ? `Reenviar código em ${resendIn}s`
                  : requestRecovery.isPending
                    ? "Enviando..."
                    : "Reenviar código"}
              </Button>
            </CardContent>
          </Card>
        )}

        {selector === "redefinePassword" && (
          <Card className="bg-transparent border-none shadow-none">
            <CardContent className="flex flex-col gap-4 p-0">
              <div>
                <Label htmlFor="password" className="text-white mb-2">
                  Senha
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Digite sua senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={iconInputClassName}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
              <div>
                <Label htmlFor="confirmPassword" className="text-white mb-2">
                  Confirmar senha
                </Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Digite sua senha novamente"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={iconInputClassName}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={20} />
                    ) : (
                      <Eye size={20} />
                    )}
                  </button>
                </div>
              </div>
              <Button
                onClick={handleRedefinePassword}
                disabled={confirmRecovery.isPending}
                className="bg-brand-green hover:bg-brand-green-hover text-brand-black font-bold rounded-full"
              >
                {confirmRecovery.isPending ? "Alterando..." : "Alterar Senha"}
              </Button>
              <Button
                onClick={() => navigate("/recover-password")}
                className="bg-transparent border-2 border-brand-light text-brand-light hover:bg-white/10 font-bold rounded-full"
              >
                Solicitar novo código
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
