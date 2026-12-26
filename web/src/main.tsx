import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { initCloudflareAnalytics } from "./lib/analytics";
import "./styles/apocunoso.css";

initCloudflareAnalytics();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
