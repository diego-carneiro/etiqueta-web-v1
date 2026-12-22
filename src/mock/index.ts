/**
 * Branch `API-test`: a aplicação usa a API real por padrão (fullstack).
 * A versão MOCK TEST (100% offline, dados fictícios) continua disponível:
 * defina VITE_MOCK_API=true no ambiente do build para ligá-la.
 */
export const MOCK_ENABLED = import.meta.env.VITE_MOCK_API === "true";
