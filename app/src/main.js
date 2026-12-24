import { mount } from "svelte";
import "./app.css";
import { platform } from "./lib/db.js";

const target = document.getElementById("app");

// Keeps the app on the device, for the browser. On Android it is there already,
// and this would go on showing the old version after an update.
if (import.meta.env.PROD && platform === "browser") navigator.serviceWorker.register("/sw.js");

if (location.search === "?check") {
  const { selfcheck } = await import("./lib/selfcheck.js");
  const list = target.appendChild(document.createElement("pre"));
  list.textContent = (await selfcheck()).join("\n");
} else {
  const { default: App } = await import("./App.svelte");
  mount(App, { target });
}
