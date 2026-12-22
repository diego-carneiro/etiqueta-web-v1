import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
} from "lucide-react";
import {
  useCreateEmployee,
  useDeleteEmployee,
  useEmployees,
  usePatchEmployee,
} from "@/api/hooks/useEmployee";
import type { Employee } from "@/api/services/employeeService";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import ErrorState from "@/components/ErrorState";
import { feedback } from "@/lib/feedback";
import {
  deactivatedEmployees,
  employeeRoles,
  type EmployeeRole,
} from "@/lib/localStore";
import { useQueries } from "@tanstack/react-query";
import { labelsTotalQuery } from "@/api/hooks/useLabels";
import { getSessionCompanyId } from "@/api/hooks/useCompanies";
import { monthName } from "@/lib/labelInsights";
import {
  C,
  PageTitle,
  PILL,
  Pill,
  cardStyle,
  oxanium,
} from "@/components/webloja/ui";

const AVATARS = [
  { bg: "#121CFA", fg: "#FFFFFF" },
  { bg: "#00020E", fg: "#E5F4FF" },
  { bg: "#E5F4FF", fg: "#0A12B8" },
];

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return (
    (parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")
  ).toUpperCase();
};

const iconButton = {
  width: 44,
  height: 44,
  borderRadius: 12,
  border: "1.5px solid #C9D4E6",
  background: "#FFFFFF",
  color: "#00020E",
  display: "grid",
  placeItems: "center",
} as const;

const pagerButton = {
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
  minHeight: 44,
  padding: "0 16px",
  borderRadius: 10,
  border: "1.5px solid #C9D4E6",
  background: "#FFFFFF",
  fontWeight: 700,
  color: "#00020E",
  cursor: "pointer",
} as const;

const ROLES: EmployeeRole[] = ["Gerente", "Trocador"];

/** Linha da lista: funcionário da API ou desativado guardado no navegador. */
type EmployeeRow = Omit<Employee, "role"> & {
  role?: EmployeeRole;
  offline?: boolean;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_HINT =
  "Mínimo de 8 caracteres, com letras e números. Passe a senha para o funcionário.";

type FormErrors = Partial<
  Record<"name" | "email" | "password" | "role", string>
>;

/** Regras de campo do cadastro/edição de funcionário. */
function validateName(name: string): string | undefined {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return "Digite nome e sobrenome.";
  return undefined;
}

function validatePassword(password: string): string | undefined {
  if (
    password.length < 8 ||
    !/[A-Za-z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    return "A senha precisa ter 8 ou mais caracteres, com letras e números.";
  }
  return undefined;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-semibold text-red-600">{message}</p>;
}

const labelClass = "text-sm font-medium text-gray-700";
const inputClass = (hasError?: boolean) =>
  `mt-1 bg-white ${hasError ? "border-red-500 focus-visible:ring-red-500/40" : ""}`;

export default function EmployeesPage() {
  // Tamanhos de página aceitos pela API: 5, 10, 50 ou 100.
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const sessionCompanyId = getSessionCompanyId() || undefined;
  const { data, isLoading, isError, error, refetch, isRefetching } =
    useEmployees({
      params: { companyId: sessionCompanyId },
      paginationHeaders: {
        page: currentPage,
        pageSize: PAGE_SIZE,
      },
    });
  const createEmployee = useCreateEmployee();
  const patchEmployee = usePatchEmployee();
  const deleteEmployee = useDeleteEmployee();

  // Etiquetas do mês por funcionário (cartões): GET /labels/total por
  // funcionário da página, sem baixar a lista de etiquetas.
  const now = new Date();
  const pageEmployeeIds = (data?.data ?? []).map((e) => e.id);
  const monthTotals = useQueries({
    queries: pageEmployeeIds.map((employeeId) =>
      labelsTotalQuery({
        employeeId,
        month: now.getMonth() + 1,
        year: now.getFullYear(),
      }),
    ),
  });
  const monthCounts = new Map<string, number>(
    pageEmployeeIds.map((id, i) => [id, monthTotals[i]?.data ?? 0]),
  );

  // ---------- Janelas ----------
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRow | null>(
    null,
  );
  // Força a releitura dos dados offline (função / desativados) após mudanças.
  const [localVersion, setLocalVersion] = useState(0);
  const bumpLocal = () => setLocalVersion((v) => v + 1);

  // Equipe inteira, para conferir e-mail repetido (só com uma janela aberta).
  const { data: teamData } = useEmployees({
    params: { companyId: sessionCompanyId },
    paginationHeaders: { page: 1, pageSize: 100 },
    enabled: createOpen || editOpen,
  });
  const team = teamData?.data ?? [];

  // ---------- Formulário (cadastrar / editar) ----------
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<EmployeeRole | "">("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const resetForm = () => {
    setName("");
    setEmail("");
    setPassword("");
    setRole("");
    setShowResetPassword(false);
    setErrors({});
  };

  const validateEmail = (value: string, ignoreId?: string) => {
    const normalized = value.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalized)) return "Digite um e-mail válido.";
    const repeated = [...team, ...deactivatedEmployees.list()].some(
      (e) => e.id !== ignoreId && e.email?.trim().toLowerCase() === normalized,
    );
    if (repeated) return "Esse e-mail já está em uso por alguém da equipe.";
    return undefined;
  };

  // A API só devolve ativos: os desativados (guardados no navegador) entram
  // no fim da última página, com o selo "Desativado".
  const offlineDeactivated = useMemo<EmployeeRow[]>(
    () =>
      deactivatedEmployees.list().map((e) => ({
        id: e.id,
        name: e.name,
        email: e.email,
        role: e.role,
        isActive: false,
        offline: true,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [localVersion],
  );
  const apiEmployees = data?.data ?? [];
  const isLastPage = currentPage >= (data?.totalPages ?? 1);
  const employees: EmployeeRow[] = [
    ...apiEmployees
      .filter((e) => !offlineDeactivated.some((d) => d.id === e.id))
      .map((e) => ({ ...e, role: employeeRoles.get(e.email) })),
    ...(isLastPage ? offlineDeactivated : []),
  ];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 0;



  // ---------- Cadastrar ----------
  const openCreate = () => {
    resetForm();
    setCreateOpen(true);
  };

  const handleCreate = () => {
    const nextErrors: FormErrors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      role: role ? undefined : "Escolha a função.",
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    const companyId = localStorage.getItem("companyId");
    if (!companyId) {
      feedback.error({
        title: "Loja não identificada",
        message:
          "Não encontramos a loja vinculada à sua sessão. Saia e entre novamente para continuar.",
      });
      return;
    }

    createEmployee.mutate(
      {
        name: name.trim().replace(/\s+/g, " "),
        email: email.trim(),
        password,
        companyId,
      },
      {
        onSuccess: () => {
          // Função: sem campo na API, fica salva no navegador.
          employeeRoles.set(email, role as EmployeeRole);
          bumpLocal();
          setCreateOpen(false);
        },
      },
    );
  };

  // ---------- Editar + Redefinir senha ----------
  const openEdit = (employee: EmployeeRow) => {
    resetForm();
    setSelectedEmployee(employee);
    setName(employee.name ?? "");
    setEmail(employee.email ?? "");
    setRole(employee.role ?? "");
    setEditOpen(true);
  };

  const handleSaveEdit = () => {
    if (!selectedEmployee) return;

    const nextErrors: FormErrors = {
      name: validateName(name),
      email: validateEmail(email, selectedEmployee.id),
      password: showResetPassword ? validatePassword(password) : undefined,
      role: role ? undefined : "Escolha a função.",
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    const trimmedName = name.trim().replace(/\s+/g, " ");
    const trimmedEmail = email.trim();

    // Função (offline): sempre salva no navegador.
    if (trimmedEmail !== selectedEmployee.email) {
      employeeRoles.rename(selectedEmployee.email, trimmedEmail);
    }
    employeeRoles.set(trimmedEmail, role as EmployeeRole);

    // Desativado: não existe mais na API; edita só a cópia local.
    if (selectedEmployee.offline) {
      deactivatedEmployees.update(selectedEmployee.id, {
        name: trimmedName,
        email: trimmedEmail,
        role: role as EmployeeRole,
      });
      bumpLocal();
      setEditOpen(false);
      feedback.success({ title: "Funcionário atualizado" });
      return;
    }
    const changes = {
      ...(trimmedName !== selectedEmployee.name ? { name: trimmedName } : {}),
      ...(trimmedEmail !== selectedEmployee.email
        ? { email: trimmedEmail }
        : {}),
      ...(showResetPassword ? { password } : {}),
    };

    if (Object.keys(changes).length === 0) {
      bumpLocal();
      setEditOpen(false);
      if (role !== selectedEmployee.role) {
        feedback.success({ title: "Funcionário atualizado" });
      }
      return;
    }

    patchEmployee.mutate(
      { id: selectedEmployee.id, data: changes },
      {
        onSuccess: () => {
          bumpLocal();
          setEditOpen(false);
        },
      },
    );
  };

  // ---------- Desativar ----------
  const openDeactivate = (employee: EmployeeRow) => {
    setSelectedEmployee(employee);
    setDeactivateOpen(true);
  };

  const handleConfirmDeactivate = () => {
    if (!selectedEmployee) return;
    const employee = selectedEmployee;
    deleteEmployee.mutate(employee.id, {
      onSuccess: () => {
        // Mantém na lista como "Desativado" (a API não devolve inativos).
        deactivatedEmployees.add({
          id: employee.id,
          name: employee.name,
          email: employee.email,
          role: employee.role,
        });
        bumpLocal();
      },
      onSettled: () => setDeactivateOpen(false),
    });
  };

  const monthLabel = monthName(new Date());

  return (
    <div className="wl-page">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <PageTitle>Funcionários</PageTitle>
          <span style={{ fontSize: 15, color: C.suave }}>
            Cada etiqueta leva o nome de quem fez o serviço.
          </span>
        </div>
        <button
          type="button"
          className="wl-btn-pri"
          onClick={openCreate}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            minHeight: 48,
            padding: "0 22px",
            border: 0,
            borderRadius: 999,
            background: C.azul,
            color: "#FFFFFF",
            fontWeight: 700,
            fontSize: 15,
          }}
        >
          <Plus size={18} strokeWidth={2.4} />
          Cadastrar funcionário
        </button>
      </div>

      {isError ? (
        <ErrorState
          error={error}
          title="Não foi possível carregar os funcionários"
          onRetry={refetch}
          isRetrying={isRefetching}
        />
      ) : isLoading ? (
        <p style={{ color: C.suave }}>Carregando funcionários...</p>
      ) : employees.length === 0 ? (
        <p style={{ color: C.suave }}>Nenhum funcionário cadastrado ainda.</p>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fill, minmax(min(100%, 280px), 1fr))",
            gap: 16,
          }}
        >
          {employees.map((employee, index) => {
            const isActive = employee.isActive !== false;
            const avatar = isActive
              ? AVATARS[index % AVATARS.length]
              : AVATARS[2];
            const count = monthCounts.get(employee.id) ?? 0;
            return (
              <article
                key={employee.id}
                style={{
                  ...cardStyle,
                  borderRadius: 20,
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                  gap: 16,
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    minWidth: 0,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      flexShrink: 0,
                      width: 48,
                      height: 48,
                      flex: "none",
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      fontFamily: oxanium,
                      fontWeight: 800,
                      fontSize: 17,
                      background: avatar.bg,
                      color: avatar.fg,
                    }}
                  >
                    {initials(employee.name)}
                  </span>
                  <span
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      minWidth: 0,
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: 16 }}>
                      {employee.name}
                    </span>
                    {/* E-mail numa linha só, com "…" e o completo no hover. */}
                    <span
                      title={employee.email}
                      style={{
                        fontSize: 13,
                        color: C.suave,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        maxWidth: "100%",
                      }}
                    >
                      {employee.email}
                    </span>
                  </span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {employee.role && <Pill {...PILL.leve}>{employee.role}</Pill>}
                  {isActive ? (
                    <Pill {...PILL.ok}>Ativo</Pill>
                  ) : (
                    <Pill {...PILL.neutro}>Desativado</Pill>
                  )}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    paddingTop: 14,
                    borderTop: `1px solid ${C.linhaFina}`,
                  }}
                >
                  <span style={{ display: "flex", flexDirection: "column" }}>
                    <span
                      style={{
                        fontFamily: oxanium,
                        fontWeight: 800,
                        fontSize: 22,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {count}
                    </span>
                    <span style={{ fontSize: 13, color: C.suave }}>
                      {count === 1 ? "etiqueta" : "etiquetas"} em {monthLabel}
                    </span>
                  </span>
                  <span style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      className="wl-ico"
                      aria-label={`Editar ${employee.name}`}
                      title="Editar"
                      onClick={() => openEdit(employee)}
                      style={iconButton}
                    >
                      <Pencil size={18} />
                    </button>
                    {isActive && (
                      <button
                        type="button"
                        className="wl-ico"
                        aria-label={`Desativar ${employee.name}`}
                        title="Desativar"
                        onClick={() => openDeactivate(employee)}
                        style={iconButton}
                      >
                        <Ban size={18} />
                      </button>
                    )}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            fontSize: 14,
            color: C.suave,
          }}
        >
          <span>
            Página {currentPage} de {totalPages} · {totalCount} na equipe
          </span>
          <span style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              style={{ ...pagerButton, opacity: currentPage <= 1 ? 0.5 : 1 }}
            >
              <ChevronLeft size={16} /> Anterior
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() =>
                setCurrentPage(Math.min(totalPages, currentPage + 1))
              }
              style={{
                ...pagerButton,
                borderColor: C.azul,
                color: C.azul,
                opacity: currentPage >= totalPages ? 0.5 : 1,
              }}
            >
              Próxima <ChevronRight size={16} />
            </button>
          </span>
        </div>
      )}

      <p style={{ margin: 0, fontSize: 13, color: C.suave }}>
        Quem sai da equipe é desativado, não apagado: as etiquetas que essa
        pessoa fez continuam com o nome dela.
      </p>

      {/* ---------- Cadastrar funcionário ---------- */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-white border-none shadow-lg rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-extrabold uppercase text-brand-black">
              Cadastrar funcionário
            </DialogTitle>
          </DialogHeader>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              handleCreate();
            }}
          >
            <div>
              <label htmlFor="create-name" className={labelClass}>
                Nome completo *
              </label>
              <Input
                id="create-name"
                autoFocus
                placeholder="Nome e sobrenome"
                maxLength={200}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass(!!errors.name)}
              />
              <FieldError message={errors.name} />
            </div>

            <div>
              <label htmlFor="create-email" className={labelClass}>
                E-mail *
              </label>
              <Input
                id="create-email"
                type="email"
                placeholder="nome@sualoja.com.br"
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass(!!errors.email)}
              />
              <p className="mt-1 text-xs text-gray-500">
                É o login do funcionário no App Parceiro.
              </p>
              <FieldError message={errors.email} />
            </div>

            <div>
              <span id="create-role" className={labelClass}>
                Função *
              </span>
              <div
                role="radiogroup"
                aria-labelledby="create-role"
                className="mt-1 grid grid-cols-2 gap-2"
              >
                {ROLES.map((option) => {
                  const selected = role === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setRole(option);
                        setErrors((prev) => ({ ...prev, role: undefined }));
                      }}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                        selected
                          ? "border-brand bg-brand-light text-brand"
                          : errors.role
                            ? "border-red-500 bg-white text-gray-700"
                            : "border-gray-300 bg-white text-gray-700 hover:bg-brand-light/60"
                      }`}
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-full border-2 ${
                          selected ? "border-brand bg-brand" : "border-gray-400"
                        }`}
                      />
                      {option}
                    </button>
                  );
                })}
              </div>
              <FieldError message={errors.role} />
            </div>
            <div>
              <label htmlFor="create-password" className={labelClass}>
                Senha inicial *
              </label>
              <Input
                id="create-password"
                type="password"
                autoComplete="new-password"
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass(!!errors.password)}
              />
              <p className="mt-1 text-xs text-gray-500">{PASSWORD_HINT}</p>
              <FieldError message={errors.password} />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                className="rounded-full"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={createEmployee.isPending}
                className="bg-brand text-white hover:bg-brand-hover rounded-full"
              >
                {createEmployee.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Cadastrando...
                  </>
                ) : (
                  "Cadastrar"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ---------- Editar funcionário + Redefinir senha ---------- */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="bg-white border-none shadow-lg rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-extrabold uppercase text-brand-black">
              Editar funcionário
            </DialogTitle>
          </DialogHeader>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveEdit();
            }}
          >
            <div>
              <label htmlFor="edit-name" className={labelClass}>
                Nome completo *
              </label>
              <Input
                id="edit-name"
                maxLength={200}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass(!!errors.name)}
              />
              <FieldError message={errors.name} />
            </div>

            <div>
              <label htmlFor="edit-email" className={labelClass}>
                E-mail *
              </label>
              <Input
                id="edit-email"
                type="email"
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass(!!errors.email)}
              />
              <p className="mt-1 text-xs text-gray-500">
                É o login do funcionário no App Parceiro.
              </p>
              <FieldError message={errors.email} />
            </div>

            <div>
              <span id="edit-role" className={labelClass}>
                Função *
              </span>
              <div
                role="radiogroup"
                aria-labelledby="edit-role"
                className="mt-1 grid grid-cols-2 gap-2"
              >
                {ROLES.map((option) => {
                  const selected = role === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setRole(option);
                        setErrors((prev) => ({ ...prev, role: undefined }));
                      }}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                        selected
                          ? "border-brand bg-brand-light text-brand"
                          : errors.role
                            ? "border-red-500 bg-white text-gray-700"
                            : "border-gray-300 bg-white text-gray-700 hover:bg-brand-light/60"
                      }`}
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-full border-2 ${
                          selected ? "border-brand bg-brand" : "border-gray-400"
                        }`}
                      />
                      {option}
                    </button>
                  );
                })}
              </div>
              <FieldError message={errors.role} />
            </div>
            {!selectedEmployee?.offline && (
              <div className="rounded-lg bg-brand-light/60 p-3">
                <p className="text-sm text-gray-700">
                  <strong>Senha do App Parceiro.</strong> Use quando o
                  funcionário esquecer a senha.
                </p>
                {showResetPassword ? (
                  <div className="mt-3">
                    <label htmlFor="edit-password" className={labelClass}>
                      Nova senha *
                    </label>
                    <Input
                      id="edit-password"
                      type="password"
                      autoFocus
                      autoComplete="new-password"
                      maxLength={128}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={inputClass(!!errors.password)}
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      {PASSWORD_HINT}
                    </p>
                    <FieldError message={errors.password} />
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowResetPassword(true)}
                    className="mt-3 rounded-full bg-white"
                  >
                    <KeyRound size={16} />
                    Redefinir senha
                  </Button>
                )}
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditOpen(false)}
                className="rounded-full"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={patchEmployee.isPending}
                className="bg-brand text-white hover:bg-brand-hover rounded-full"
              >
                {patchEmployee.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ---------- Desativar funcionário ---------- */}
      <Dialog open={deactivateOpen} onOpenChange={setDeactivateOpen}>
        <DialogContent className="bg-white border-none shadow-lg rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-extrabold uppercase text-brand-black">
              Desativar funcionário?
            </DialogTitle>
            <DialogDescription className="text-gray-700">
              Ao desativar, <strong>{selectedEmployee?.name}</strong> perde o
              acesso ao App Parceiro na hora.
            </DialogDescription>
          </DialogHeader>
          <ul className="list-disc space-y-1 pl-5 text-sm text-gray-600">
            <li>
              As etiquetas já registradas continuam salvas, com o nome de quem
              fez.
            </li>
            <li>O nome continua no Histórico da loja.</li>
          </ul>
          <DialogFooter className="pt-2">
            <Button
              variant="outline"
              onClick={() => setDeactivateOpen(false)}
              className="rounded-full"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmDeactivate}
              disabled={!selectedEmployee || deleteEmployee.isPending}
              className="bg-red-700 text-white hover:bg-red-800 rounded-full"
            >
              {deleteEmployee.isPending ? "Desativando..." : "Desativar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
