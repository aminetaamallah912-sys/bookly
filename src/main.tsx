import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./globals.css";
import "./styles/customer.css";
import "./styles/aesthetic.css";
import "./styles/platform-admin.css";

createRoot(document.getElementById("root")!).render(<App />);
