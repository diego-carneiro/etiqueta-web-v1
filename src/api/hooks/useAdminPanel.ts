import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getAdminPanel,
  type AdminPanelFilters,
} from "../services/adminService";

export const useAdminPanel = (filters: AdminPanelFilters = {}) =>
  useQuery({
    queryKey: ["admin", "panel", filters],
    queryFn: () => getAdminPanel(filters),
    placeholderData: keepPreviousData,
  });
