const TOKEN_KEY = "token";
const COMPANY_ID_KEY = "companyId";

export const authStorage = {
  setToken: (token: string) => {
    localStorage.setItem(TOKEN_KEY, token);
  },
  getToken: () => {
    return localStorage.getItem(TOKEN_KEY);
  },
  /** Loja da sessão (só existe no login de loja; o admin vê todas). */
  getCompanyId: () => localStorage.getItem(COMPANY_ID_KEY) ?? "",
  setCompanyId: (companyId: string) => {
    localStorage.setItem(COMPANY_ID_KEY, companyId);
  },
  clearCompanyId: () => {
    localStorage.removeItem(COMPANY_ID_KEY);
  },
  /** Encerra a sessão local: remove o token e a loja vinculada. */
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(COMPANY_ID_KEY);
    localStorage.removeItem("loggedUserName");
  },
};
