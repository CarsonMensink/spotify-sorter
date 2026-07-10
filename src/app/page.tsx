"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  getCanonicalAppUrl,
  getSpotifyClientId,
  loginWithSpotify,
} from "@/lib/spotify-auth";
import type { SpotifySession } from "@/lib/types";

function LandingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [session, setSession] = useState<SpotifySession | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const hasClientId = Boolean(getSpotifyClientId());
  const authError = searchParams.get("error");

  useEffect(() => {
    const canonicalUrl = getCanonicalAppUrl(window.location.href);
    if (canonicalUrl) {
      window.location.replace(canonicalUrl);
      return;
    }

    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((data: SpotifySession) => setSession(data))
      .catch(() => setSession({ authenticated: false }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (session?.authenticated) {
      router.replace("/sort");
    }
  }, [session, router]);

  const handleConnect = async () => {
    setLoginError(null);
    setConnecting(true);
    try {
      await loginWithSpotify();
    } catch (error) {
      setConnecting(false);
      if (error instanceof Error && error.message === "missing_client_id") {
        setLoginError("App is not configured yet. See setup steps below.");
      } else {
        setLoginError("Could not start Spotify login. Please try again.");
      }
    }
  };

  if (loading || session?.authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--spotify-green)] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="flex max-w-md flex-col items-center gap-8 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--spotify-green)] shadow-lg shadow-[var(--spotify-green)]/20">
          <svg className="h-10 w-10 text-black" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z" />
          </svg>
        </div>

        <div className="space-y-3">
          <h1 className="text-4xl font-bold tracking-tight text-white">Spotify Sorter</h1>
          <p className="text-[var(--text-secondary)]">
            Empty your liked songs inbox, one track at a time. Preview, pick a playlist, move on.
          </p>
        </div>

        {(loginError || authError) && (
          <div className="w-full rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400 ring-1 ring-red-500/20">
            {loginError ?? "Login failed. Please try again."}
          </div>
        )}

        <div className="flex w-full flex-col gap-3">
          <button
            type="button"
            onClick={handleConnect}
            disabled={connecting || !hasClientId}
            className="rounded-full bg-[var(--spotify-green)] px-8 py-3.5 text-center text-base font-bold text-black transition-colors hover:bg-[var(--spotify-green-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {connecting ? "Redirecting to Spotify..." : "Connect with Spotify"}
          </button>
          <p className="text-xs text-[var(--text-muted)]">
            You&apos;ll log in on Spotify&apos;s website — we never see your password
          </p>
        </div>

        {!hasClientId && (
          <div className="w-full rounded-xl bg-[var(--bg-elevated)] px-5 py-4 text-left ring-1 ring-[var(--border-subtle)]">
            <p className="mb-2 text-sm font-semibold text-white">One-time developer setup</p>
            <ol className="list-decimal space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
              <li>
                Create a free app at{" "}
                <a
                  href="https://developer.spotify.com/dashboard"
                  className="text-[var(--spotify-green)] hover:underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  developer.spotify.com
                </a>
              </li>
              <li>
                Add redirect URI:{" "}
                <code className="text-[var(--text-muted)]">http://127.0.0.1:3000/callback</code>
              </li>
              <li>
                Copy <code className="text-[var(--text-muted)]">.env.example</code> to{" "}
                <code className="text-[var(--text-muted)]">.env.local</code> and paste your Client
                ID
              </li>
              <li>Restart the dev server</li>
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--spotify-green)] border-t-transparent" />
        </div>
      }
    >
      <LandingContent />
    </Suspense>
  );
}
