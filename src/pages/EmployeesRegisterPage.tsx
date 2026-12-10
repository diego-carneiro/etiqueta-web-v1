import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useCreateEmployee } from "@/api/hooks/useEmployee";
import { feedback } from "@/lib/feedback";

export default function EmployeeRegister() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    taxId: "",
  });

  const { mutate, isPending } = useCreateEmployee();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const missingFields = [
      !formData.name.trim() && "Nome",
      !formData.taxId.trim() && "CPF",
      !formData.email.trim() && "E-mail",
      !formData.password && "Senha",
    ].filter((field): field is string => Boolean(field));

    if (missingFields.length > 0) {
      feedback.error({
        title: "Campos obrigatórios",
        message: "Preencha todos os campos para cadastrar o funcionário.",
        details: missingFields.map((field) => `${field} não informado.`),
      });
      return;
    }

    const companyId = localStorage.getItem("companyId");
    if (!companyId) {
      feedback.error({
        title: "Loja não identificada",
        message:
          "Não encontramos a loja vinculada à sua sessão. Saia e entre novamente para continuar.",
      });
      return;
    }

    // Sucesso e erro são comunicados pelo feedback global (ver useEmployee).
    // Em caso de erro, os dados digitados são mantidos para correção.
    mutate(
      { ...formData, companyId },
      {
        onSuccess: () => {
          setFormData({ name: "", email: "", password: "", taxId: "" });
          navigate("/app/employees");
        },
      },
    );
  };

  return (
    <div className="min-h-screen bg-brand-light px-8 flex items-center">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 w-100 mx-auto"
      >
        <div className="flex flex-col space-y-1">
          <label className="text-sm font-medium text-gray-700">Nome</label>
          <Input
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Digite um nome"
            className="bg-white border-none shadow-sm"
          />
        </div>

        <div className="flex flex-col space-y-1">
          <label className="text-sm font-medium text-gray-700">CPF</label>
          <Input
            name="taxId"
            value={formData.taxId}
            onChange={handleChange}
            placeholder="000.000.000-00"
            className="bg-white border-none shadow-sm"
          />
        </div>

        <div className="flex flex-col space-y-1">
          <label className="text-sm font-medium text-gray-700">E-mail</label>
          <Input
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="exemplo@exemplo.com"
            className="bg-white border-none shadow-sm"
          />
        </div>

        <div className="flex flex-col space-y-1">
          <label className="text-sm font-medium text-gray-700">Senha</label>
          <Input
            name="password"
            type="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Sua senha"
            className="bg-white border-none shadow-sm"
          />
        </div>

        <div className="mt-6">
          <Button
            type="submit"
            disabled={isPending}
            className="bg-brand text-white hover:bg-brand-hover w-full"
          >
            {isPending ? "Cadastrando..." : "Cadastrar"}
          </Button>
        </div>
      </form>
    </div>
  );
}
