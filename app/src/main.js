import { Capacitor } from "@capacitor/core";
import { mount } from "svelte";
import "./app.css";
import App from "./App.svelte";

// Keeps the app on the device, for the browser. On Android it is there already,
// and this would go on showing the old version after an update.
if (import.meta.env.PROD && !Capacitor.isNativePlatform()) navigator.serviceWorker.register("/sw.js");

export default mount(App, { target: document.getElementById("app") });
