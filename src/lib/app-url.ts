const LOCAL_SPOTIFY_REDIRECT_URI = "http://127.0.0.1:3000/callback";

type AppEnvironment = "development" | "production" | "test";

function getProductionOrigin(configuredUrl = process.env.NEXT_PUBLIC_APP_URL): string {
  if (!configuredUrl) {
    throw new Error("NEXT_PUBLIC_APP_URL is required in production.");
  }

  let url: URL;
  try {
    url = new URL(configuredUrl);
  } catch {
    throw new Error("NEXT_PUBLIC_APP_URL must be an absolute HTTPS origin.");
  }

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("NEXT_PUBLIC_APP_URL must be an HTTPS origin without a path.");
  }

  return url.origin;
}

/** Spotify OAuth callback URL. Local is fixed; production uses NEXT_PUBLIC_APP_URL. */
export function getSpotifyRedirectUri(
  environment: AppEnvironment = process.env.NODE_ENV,
  configuredUrl: string | undefined = process.env.NEXT_PUBLIC_APP_URL,
): string {
  if (environment !== "production") return LOCAL_SPOTIFY_REDIRECT_URI;
  return `${getProductionOrigin(configuredUrl)}/callback`;
}
