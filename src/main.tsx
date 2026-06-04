  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";
  import { TranslationProvider } from "./app/contexts/TranslationContext.tsx";

  createRoot(document.getElementById("root")!).render(
    <TranslationProvider>
      <App />
    </TranslationProvider>
  );