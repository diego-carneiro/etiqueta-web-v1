const TOKEN_KEY = "token";
const COMPANY_ID_KEY = "companyId";

export const authStorage = {
  setToken: (token: string) => {
    localStorage.setItem(TOKEN_KEY, token);
  },
  getToken: () => {
    return localStorage.getItem(TOKEN_KEY);
  },
  /** Encerra a sessão local: remove o token e a loja vinculada. */
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(COMPANY_ID_KEY);
    localStorage.removeItem("loggedUserName");
  },
};
