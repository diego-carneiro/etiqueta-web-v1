import { useMemo, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const { data, isLoading, isError, error, refetch, isRefetching } =
    useEmployees({
      paginationHeaders: {
        page: currentPage,
        pageSize: PAGE_SIZE,
      },
    });
  const createEmployee = useCreateEmployee();
  const patchEmployee = usePatchEmployee();
  const deleteEmployee = useDeleteEmployee();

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
    paginationHeaders: { page: 1, pageSize: 500 },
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
        serviceCenterId: "",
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

  const visiblePages = useMemo(
    () =>
      Array.from({ length: totalPages }, (_, i) => i + 1).filter(
        (page) =>
          page === 1 ||
          page === totalPages ||
          Math.abs(page - currentPage) <= 1,
      ),
    [currentPage, totalPages],
  );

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

  return (
    <div className="flex flex-col min-h-screen p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-2xl font-extrabold uppercase text-brand-black">
            Funcionários
          </h1>
          <p className="text-sm text-gray-500">
            Cada etiqueta leva o nome de quem fez o serviço.
            {!isLoading && ` ${totalCount} na equipe.`}
          </p>
        </div>
        <Button
          className="bg-brand text-white hover:bg-brand-hover px-5 py-2 text-sm font-semibold rounded-full"
          onClick={openCreate}
        >
          <Plus size={16} />
          Cadastrar funcionário
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-y-auto p-4">
          <Table className="w-full border-separate [border-spacing:0_14px]">
            <TableHeader className="[&_tr]:border-0">
              <TableRow className="border-0">
                <TableHead>#</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Função</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow className="border-0">
                  <TableCell
                    colSpan={6}
                    className="text-center text-gray-400 py-8 border-0"
                  >
                    Carregando funcionários...
                  </TableCell>
                </TableRow>
              ) : isError ? (
                <TableRow className="border-0 hover:bg-transparent">
                  <TableCell
                    colSpan={6}
                    className="border-0 py-6 whitespace-normal"
                  >
                    <ErrorState
                      error={error}
                      title="Não foi possível carregar os funcionários"
                      onRetry={refetch}
                      isRetrying={isRefetching}
                      className="shadow-none"
                    />
                  </TableCell>
                </TableRow>
              ) : employees.length === 0 ? (
                <TableRow className="border-0">
                  <TableCell
                    colSpan={6}
                    className="text-center text-gray-400 py-8 border-0"
                  >
                    Nenhum funcionário encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                employees.map((employee, index) => {
                  const isActive = employee.isActive !== false;
                  return (
                    <TableRow
                      key={employee.id}
                      className="border-0 hover:bg-brand-light/60 transition-colors"
                    >
                      <TableCell>
                        {(currentPage - 1) * PAGE_SIZE + index + 1}
                      </TableCell>
                      <TableCell>{employee.name}</TableCell>
                      <TableCell>{employee.email}</TableCell>
                      <TableCell>
                        {employee.role ? (
                          <span className="rounded-full bg-brand-light px-2.5 py-0.5 text-xs font-semibold text-brand">
                            {employee.role}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isActive
                              ? "bg-brand-black text-white"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {isActive ? "Ativo" : "Desativado"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Editar ${employee.name}`}
                          title="Editar"
                          onClick={() => openEdit(employee)}
                        >
                          <Pencil className="h-4 w-4 text-gray-500 hover:text-brand transition-colors" />
                        </Button>
                        {isActive && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Desativar ${employee.name}`}
                            title="Desativar"
                            onClick={() => openDeactivate(employee)}
                          >
                            <Ban className="h-4 w-4 text-gray-400 hover:text-red-600 transition-colors" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <div className="border-t border-gray-100 px-6 py-3 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Página {currentPage} de {totalPages} &mdash; {totalCount}{" "}
              funcionários no total
            </p>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-500 hover:bg-brand-light disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {visiblePages
                .reduce<(number | "...")[]>((acc, p, idx, arr) => {
                  if (
                    idx > 0 &&
                    typeof arr[idx - 1] === "number" &&
                    p - (arr[idx - 1] as number) > 1
                  ) {
                    acc.push("...");
                  }
                  acc.push(p);
                  return acc;
                }, [])
                .map((item, idx) =>
                  item === "..." ? (
                    <span
                      key={`ellipsis-${idx}`}
                      className="w-8 text-center text-gray-400 text-sm"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      onClick={() => setCurrentPage(item as number)}
                      className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                        currentPage === item
                          ? "bg-brand text-white"
                          : "text-gray-600 hover:bg-brand-light"
                      }`}
                    >
                      {item}
                    </button>
                  ),
                )}

              <button
                onClick={() =>
                  setCurrentPage(Math.min(totalPages, currentPage + 1))
                }
                disabled={currentPage === totalPages}
                className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-500 hover:bg-brand-light disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-gray-500">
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
