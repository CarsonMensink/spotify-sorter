const LOCAL_SPOTIFY_REDIRECT_URI = "http://127.0.0.1:3000/callback";
const LOCAL_APP_ORIGINS = new Set(["http://127.0.0.1:3000", "http://localhost:3000"]);

type AppEnvironment = "development" | "production" | "test";

function parseOrigin(urlValue: string, errorPrefix: string): string {
  let url: URL;
  try {
    url = new URL(urlValue);
  } catch {
    throw new Error(`${errorPrefix} must be an absolute HTTPS origin.`);
  }

  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error(`${errorPrefix} must be an origin without a path.`);
  }

  return url.origin;
}

function getRuntimeOrigin(currentOrigin: string): string {
  const origin = parseOrigin(currentOrigin, "Current app URL");

  if (LOCAL_APP_ORIGINS.has(origin)) {
    return "http://127.0.0.1:3000";
  }

  if (!origin.startsWith("https://")) {
    throw new Error("Current app URL must be an HTTPS origin.");
  }

  return origin;
}

function getProductionOrigin(configuredUrl = process.env.NEXT_PUBLIC_APP_URL): string {
  if (!configuredUrl) {
    throw new Error("NEXT_PUBLIC_APP_URL is required in production.");
  }

  const origin = parseOrigin(configuredUrl, "NEXT_PUBLIC_APP_URL");

  if (!origin.startsWith("https://")) {
    throw new Error("NEXT_PUBLIC_APP_URL must be an HTTPS origin.");
  }

  return origin;
}

/**
 * Spotify OAuth callback URL.
 * Local is fixed to Spotify's registered loopback URL; deployed builds prefer the
 * current request/browser origin so preview deployments do not bounce to prod.
 */
export function getSpotifyRedirectUri(
  environment: AppEnvironment = process.env.NODE_ENV,
  configuredUrl: string | undefined = process.env.NEXT_PUBLIC_APP_URL,
  currentOrigin?: string,
): string {
  if (environment !== "production") return LOCAL_SPOTIFY_REDIRECT_URI;
  if (currentOrigin) return `${getRuntimeOrigin(currentOrigin)}/callback`;
  return `${getProductionOrigin(configuredUrl)}/callback`;
}
