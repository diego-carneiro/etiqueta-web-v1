import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Router } from "./routes";
import { RouterProvider } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./api/queryClient";
import FeedbackHost from "./components/FeedbackHost";
import MockBadge from "./mock/MockBadge";
import { MOCK_ENABLED } from "./mock";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/oxanium/600.css";
import "@fontsource/oxanium/700.css";
import "@fontsource/oxanium/800.css";
import "./index.css";
import "./styles/webloja.css";

if (MOCK_ENABLED) document.title = `[MOCK TEST] ${document.title}`;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={Router} />
      <FeedbackHost />
      {MOCK_ENABLED && <MockBadge />}
    </QueryClientProvider>
  </StrictMode>
);
