import api from "../axios";

/**
 * Recuperação de senha de lojas (e clientes): uma tela só, sem tipo de conta.
 * O backend envia por e-mail um código de 6 caracteres, válido por 30 minutos.
 * Não há recuperação de senha para Admin na API.
 */

export type PasswordRecoveryConfirmParams = {
  email: string;
  code: string;
  newPassword: string;
};

/** Sempre responde 204, mesmo para e-mail não cadastrado (sem enumeração). */
export const requestPasswordRecovery = async (email: string): Promise<void> => {
  await api.post("/auth/password-recovery", { email: email.trim() });
};

/** 204 em caso de sucesso; 400 para código inválido/expirado ou senha fora da política. */
export const confirmPasswordRecovery = async ({
  email,
  code,
  newPassword,
}: PasswordRecoveryConfirmParams): Promise<void> => {
  await api.post("/auth/password-recovery/confirm", {
    email: email.trim(),
    code: code.replace(/\s+/g, "").toUpperCase(),
    newPassword,
  });
};
