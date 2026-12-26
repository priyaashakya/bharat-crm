import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import "./index.css";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { useTheme } from "./lib/theme";

function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      position="top-right"
      richColors
      theme={theme}
      toastOptions={{
        style: {
          borderRadius: "16px",
          backdropFilter: "blur(14px)",
          boxShadow: "var(--shadow-lift)",
        },
      }}
    />
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        {/* Global toast notifications */}
        <ThemedToaster />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
