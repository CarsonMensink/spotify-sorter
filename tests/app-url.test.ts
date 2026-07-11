import { describe, expect, test } from "vitest";
import { getSpotifyRedirectUri } from "@/lib/app-url";

describe("spotify redirect URI", () => {
  test("uses the fixed loopback callback in development", () => {
    expect(getSpotifyRedirectUri("development")).toBe(
      "http://127.0.0.1:3000/callback",
    );
    expect(getSpotifyRedirectUri("development", "https://ignored.example.com")).toBe(
      "http://127.0.0.1:3000/callback",
    );
  });

  test("uses the configured production origin for the OAuth callback", () => {
    expect(getSpotifyRedirectUri("production", "https://sort.example.com")).toBe(
      "https://sort.example.com/callback",
    );
  });

  test("uses the current deployed origin before the configured production origin", () => {
    expect(
      getSpotifyRedirectUri(
        "production",
        "https://prod.example.com",
        "https://preview.example.com",
      ),
    ).toBe("https://preview.example.com/callback");
  });

  test("normalizes local runtime origins to the registered loopback callback", () => {
    expect(
      getSpotifyRedirectUri(
        "production",
        "https://prod.example.com",
        "http://localhost:3000",
      ),
    ).toBe("http://127.0.0.1:3000/callback");
  });

  test("fails clearly when the production origin is missing", () => {
    expect(() => getSpotifyRedirectUri("production", undefined)).toThrow(
      "NEXT_PUBLIC_APP_URL is required in production",
    );
  });

  test.each([
    ["not a URL", "absolute HTTPS origin"],
    ["http://sort.example.com", "must be an HTTPS origin"],
    ["https://sort.example.com/app", "without a path"],
  ])("rejects invalid production origin %s", (configured, message) => {
    expect(() => getSpotifyRedirectUri("production", configured)).toThrow(message);
  });

  test.each([
    ["http://preview.example.com", "must be an HTTPS origin"],
    ["https://preview.example.com/app", "without a path"],
  ])("rejects invalid runtime origin %s", (currentOrigin, message) => {
    expect(() =>
      getSpotifyRedirectUri("production", "https://prod.example.com", currentOrigin),
    ).toThrow(message);
  });
});
