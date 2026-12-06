import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { api } from "./lib/api";
import "./store/theme";
import "./styles.css";

async function bootstrap(): Promise<void> {
  // Make sure the session cookie exists before parallel API calls from the
  // app create separate sessions (Vite dev mode serves HTML itself).
  try {
    await api.ensureSession();
  } catch {
    // Let the app render and show its normal connection/health error.
  }

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
}

void bootstrap();
