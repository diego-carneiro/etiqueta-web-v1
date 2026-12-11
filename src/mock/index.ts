/**
 * Versão MOCK TEST (branch `mock-test`): a aplicação roda 100% offline, com
 * dados fictícios. Ligada por padrão; para apontar de novo para a API real,
 * defina VITE_MOCK_API=false no ambiente do build.
 */
export const MOCK_ENABLED = import.meta.env.VITE_MOCK_API !== "false";
