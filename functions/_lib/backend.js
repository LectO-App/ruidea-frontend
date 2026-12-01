// Which back end a request to the Pages Function goes to. Only the production hosts reach the
// production back end. Every other host (*.pages.dev previews, branch aliases) goes to the
// STAGING_BACKEND_URL Pages variable, and gets an error instead when that is missing or names a
// production host, so a preview never reads or writes real applicants' data.

export const PRODUCTION_BACKEND = "https://ruidea.lemonmushroom-83b52dc7.westeurope.azurecontainerapps.io";

const PRODUCTION_HOSTS = ["pasaporte.dea.ong", "admin.pasaporte.dea.ong"];

// A staging URL that names one of these would forward a preview to production.
const FORBIDDEN_STAGING_HOSTS = [new URL(PRODUCTION_BACKEND).hostname, "ruidea.azurewebsites.net", ...PRODUCTION_HOSTS];

export function chooseBackend(host, env) {
  if (PRODUCTION_HOSTS.includes(host)) return { backend: PRODUCTION_BACKEND };

  const configured = ((env && env.STAGING_BACKEND_URL) || "").trim();
  if (!configured) return { error: "STAGING_BACKEND_URL is not set for this preview" };

  let url;
  try {
    url = new URL(configured);
  } catch {
    return { error: "STAGING_BACKEND_URL is not a URL" };
  }
  if (url.protocol !== "https:") return { error: "STAGING_BACKEND_URL must use https" };
  if (FORBIDDEN_STAGING_HOSTS.includes(url.hostname)) return { error: "STAGING_BACKEND_URL points at production" };

  return { backend: configured.replace(/\/+$/, "") };
}
