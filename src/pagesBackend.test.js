import { chooseBackend, PRODUCTION_BACKEND } from "../functions/_lib/backend";

const STAGING = "https://ruidea-staging.example.test";

describe("chooseBackend", () => {
  test.each(["pasaporte.dea.ong", "admin.pasaporte.dea.ong"])("%s goes to production", (host) => {
    expect(chooseBackend(host, { STAGING_BACKEND_URL: STAGING })).toEqual({ backend: PRODUCTION_BACKEND });
  });

  test.each(["abc123.ruidea.pages.dev", "claude-gon-96.ruidea.pages.dev", "ruidea.pages.dev", "localhost"])(
    "%s goes to the staging back end",
    (host) => {
      expect(chooseBackend(host, { STAGING_BACKEND_URL: STAGING })).toEqual({ backend: STAGING });
    }
  );

  test("a trailing slash on the staging URL is dropped", () => {
    expect(chooseBackend("x.ruidea.pages.dev", { STAGING_BACKEND_URL: STAGING + "/" })).toEqual({ backend: STAGING });
  });

  test("a host that only ends like a production host is not production", () => {
    expect(chooseBackend("evilpasaporte.dea.ong", { STAGING_BACKEND_URL: STAGING })).toEqual({ backend: STAGING });
  });

  test.each([
    ["no env", undefined],
    ["unset", {}],
    ["empty", { STAGING_BACKEND_URL: "  " }],
    ["not a URL", { STAGING_BACKEND_URL: "staging" }],
    ["not https", { STAGING_BACKEND_URL: "http://ruidea-staging.example.test" }],
    ["the production back end", { STAGING_BACKEND_URL: PRODUCTION_BACKEND }],
    ["the production back end, other case and path", { STAGING_BACKEND_URL: PRODUCTION_BACKEND.toUpperCase() + "/x" }],
    ["the production front end proxy", { STAGING_BACKEND_URL: "https://pasaporte.dea.ong/api" }],
    ["the admin front end", { STAGING_BACKEND_URL: "https://admin.pasaporte.dea.ong/api" }],
    ["the old App Service", { STAGING_BACKEND_URL: "https://ruidea.azurewebsites.net" }],
  ])("a preview with the staging URL %s gets an error, never production", (_, env) => {
    const choice = chooseBackend("abc123.ruidea.pages.dev", env);
    expect(choice.backend).toBeUndefined();
    expect(choice.error).toEqual(expect.any(String));
  });
});
