# Etiqueta Digital — versão MOCK TEST (branch `mock-test`)

Esta branch roda **100% offline, com dados fictícios**: nenhuma requisição sai
do navegador. Serve para a equipe navegar por todas as telas (loja e admin)
sem depender do backend. Um selo amarelo **MOCK TEST** no topo da tela indica
essa versão; clique nele para ver os acessos e restaurar os dados.

**Como entrar**

- Loja: qualquer e-mail e senha (ex.: `loja@exemplo.com.br`, loja "Auto Center Fundador").
- Cadastro em análise: `pendente@exemplo.com.br` (mostra a tela de aguardando aprovação).
- Admin: `/admin/sign-in` com qualquer e-mail e senha.
- Buscar placa: placas com histórico aparecem no selo; qualquer outra placa
  válida cria um carro fictício; `ZZZ9Z99` simula "carro não encontrado".
- Recuperação de senha: qualquer código de 6 caracteres.
- Cliente pendente: a busca recente com o selo "Cliente pendente" abre a tela
  Aprovar cliente (passo 1 da Nova etiqueta). Carro pendente não tem etiquetas.

**Como funciona**

- `src/mock/` — adapter do axios (`adapter.ts`), rotas simuladas
  (`handlers.ts`), gerador de dados (`seed.ts`), persistência (`db.ts`) e o selo
  (`MockBadge.tsx`).
- As alterações feitas nas telas ficam salvas no `localStorage` do navegador.
  O banco é recriado em "Restaurar dados" ou a cada novo dia (para as datas
  continuarem atuais); nesse caso o sistema pede login de novo.
- Campos que a API ainda não tem e que só existem no MOCK TEST: combustível e
  cor do carro, "Quem fez o serviço" e prazo em meses da Nova etiqueta, nome
  do responsável no cadastro e vencimento das faturas. Buscas recentes, função
  e funcionários desativados ficam no navegador (`src/lib/localStore.ts`).
- Para apontar de novo para a API real, faça o build com `VITE_MOCK_API=false`.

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
