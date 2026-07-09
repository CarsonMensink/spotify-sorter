export function openInSpotifyApp(trackId: string): void {
  const anchor = document.createElement("a");
  anchor.href = `spotify:track:${trackId}`;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}
