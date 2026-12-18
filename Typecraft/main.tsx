import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/special-elite/latin-400.css";
import "@fontsource/courier-prime/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./studio.css";
import App from "./App";
createRoot(document.getElementById("root")!).render(<App />);
if (
  import.meta.env.PROD &&
  location.protocol !== "file:" &&
  "serviceWorker" in navigator
)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
