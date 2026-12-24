# Etiqueta Digital — versão API TEST (branch `API-test`)

Esta branch é a versão **MOCK TEST** (mesmo visual e mesmas telas) ligada à
**API real**, para testar o app de forma fullstack. A API depende do ambiente
(`src/api/config.ts`):

| Onde roda | API |
| --- | --- |
| `etiquetadigital.app` (produção, branch `main`) | `https://api.etiquetadigital.app` (sem Swagger) |
| Previews da Vercel e localhost | `https://api-staging.etiquetadigital.app` (Swagger em `/swagger/index.html`) |

`VITE_API_URL` no build sobrescreve a escolha.

- Por padrão usa a API real. Para voltar aos dados fictícios, faça o build
  com `VITE_MOCK_API=true` (o selo amarelo MOCK TEST volta a aparecer).
- Contrato dos services (`src/api/services`) alinhado aos schemas do Swagger
  (EmployeeDTO, CustomerDTO, VehicleDTO, LabelDTO, LabelCreateDTO,
  CompanyDTO, CompanyCreateDTO, PaymentDTO…). O Swagger é a fonte de verdade
  das regras de negócio.
- Retorno do backend (14/12/2026):
  - Vêm da API: cor e combustível do carro (`VehicleDTO.color` e
    `fuelType`), data da próxima troca por item (`nextChangeDate`, opcional
    no `LabelItemCreateDTO`), vencimento da fatura (`PaymentDTO.dueDate`),
    data de cadastro da loja (`CompanyDTO.createdAt`) e CPF do motorista
    (`Customer.taxId`, 11 dígitos).
  - Não vão existir na API: função do funcionário (Gerente/Trocador) e
    responsável da loja. Ficam só no navegador (`src/lib/localStore.ts`).
  - Buscas recentes e funcionários desativados vêm da API
    (`GET /vehicles/recentSearches` e `GET /employees?includeInactive=true`).
  - Paginação: no máximo 100 por página (o front usa 5, 10, 50 ou 100).
    Contadores usam `GET /labels/total` e `GET /payments/summary`.

---

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default tseslint.config({
  extends: [
    // Remove ...tseslint.configs.recommended and replace with this
    ...tseslint.configs.recommendedTypeChecked,
    // Alternatively, use this for stricter rules
    ...tseslint.configs.strictTypeChecked,
    // Optionally, add this for stylistic rules
    ...tseslint.configs.stylisticTypeChecked,
  ],
  languageOptions: {
    // other options...
    parserOptions: {
      project: ['./tsconfig.node.json', './tsconfig.app.json'],
      tsconfigRootDir: import.meta.dirname,
    },
  },
})
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default tseslint.config({
  plugins: {
    // Add the react-x and react-dom plugins
    'react-x': reactX,
    'react-dom': reactDom,
  },
  rules: {
    // other rules...
    // Enable its recommended typescript rules
    ...reactX.configs['recommended-typescript'].rules,
    ...reactDom.configs.recommended.rules,
  },
})
```
