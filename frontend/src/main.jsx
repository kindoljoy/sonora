import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";
import { usePlayer } from "./store/player";

// Dev-only handle for debugging playback from the console.
if (import.meta.env.DEV) window.__sonoraPlayer = usePlayer;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
