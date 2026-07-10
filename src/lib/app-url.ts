export const LOCAL_APP_ORIGIN = "http://127.0.0.1:3000";

type AppEnvironment = "development" | "production" | "test";

function invalidAppUrl(reason: string): never {
  throw new Error(`Invalid NEXT_PUBLIC_APP_URL: ${reason}`);
}

export function getAppOrigin(
  environment: AppEnvironment = process.env.NODE_ENV,
  configuredUrl: string | undefined = process.env.NEXT_PUBLIC_APP_URL,
): string {
  if (environment !== "production") {
    return LOCAL_APP_ORIGIN;
  }

  if (!configuredUrl) {
    throw new Error(
      "NEXT_PUBLIC_APP_URL is required in production and must be the canonical HTTPS origin.",
    );
  }

  let url: URL;
  try {
    url = new URL(configuredUrl);
  } catch {
    invalidAppUrl("provide an absolute HTTPS origin, for example https://sort.example.com");
  }

  if (url.protocol !== "https:") {
    invalidAppUrl("production origins must use HTTPS");
  }
  if (url.username || url.password) {
    invalidAppUrl("credentials are not allowed");
  }
  if (url.pathname !== "/" || url.search || url.hash) {
    invalidAppUrl("provide only the origin, without a path, query, or fragment");
  }

  return url.origin;
}

export function getCanonicalAppUrl(
  currentUrl: string,
  environment: AppEnvironment = process.env.NODE_ENV,
  configuredUrl: string | undefined = process.env.NEXT_PUBLIC_APP_URL,
): string | null {
  const current = new URL(currentUrl);
  const canonicalOrigin = getAppOrigin(environment, configuredUrl);

  if (current.origin === canonicalOrigin) {
    return null;
  }

  const canonical = new URL(`${current.pathname}${current.search}${current.hash}`, canonicalOrigin);
  return canonical.toString();
}

export function getSpotifyRedirectUri(
  environment: AppEnvironment = process.env.NODE_ENV,
  configuredUrl: string | undefined = process.env.NEXT_PUBLIC_APP_URL,
): string {
  return `${getAppOrigin(environment, configuredUrl)}/callback`;
}
