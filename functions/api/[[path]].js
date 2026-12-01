/**
 * Cloudflare Pages Function — same-origin API proxy.
 *
 * The browser calls https://pasaporte.dea.ong/api/*  and this forwards it to the backend at
 * the RUIDEA backend on Azure Container Apps (since 2026-11-10; before, the App Service
 * https://ruidea.azurewebsites.net). Because the browser only ever sees pasaporte.dea.ong,
 * the httpOnly session cookie is FIRST-PARTY — which is what makes login work in Safari/iOS,
 * where third-party cookies are blocked outright regardless of SameSite=None.
 *
 * The backend sets a host-only cookie (no Domain attribute), so the browser scopes it to
 * pasaporte.dea.ong automatically. No backend change required.
 *
 * Previews and branch aliases go to the staging back end instead (../_lib/backend.js and
 * ruidea-backend's docs/STAGING.md).
 */

import { chooseBackend } from "../_lib/backend";

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  const { backend, error } = chooseBackend(url.hostname, env);
  if (!backend) {
    return new Response(JSON.stringify({ message: "Servicio no disponible en esta vista previa", error }), {
      status: 503,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  // Strip the /api prefix; keep the rest of the path and the query string.
  const path = url.pathname.replace(/^\/api/, "") || "/";
  const target = backend + path + url.search;

  // Copy method, headers, and body onto the new URL. fetch() recomputes the upstream Host,
  // and Set-Cookie / status / body from the backend pass straight back to the browser.
  const proxied = new Request(target, request);

  // The visitor's country from Cloudflare's geolocation, for the back end's verification
  // statistics (country totals only). Never forward a value the client sent itself; the back
  // end trusts this header only when CF-Worker names this Pages project.
  proxied.headers.delete("X-Visitor-Country");
  if (request.cf && request.cf.country) proxied.headers.set("X-Visitor-Country", request.cf.country);

  return fetch(proxied);
}
