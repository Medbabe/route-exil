import { createRoot } from "react-dom/client";
import "./style.css";
import App from "./App";
if (new URLSearchParams(location.search).has("static")) document.body.classList.add("static");
createRoot(document.getElementById("root")!).render(<App />);
