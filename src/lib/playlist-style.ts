const EMOJIS = ["🎵", "🎧", "🌙", "🔥", "✨", "🎤", "💿", "🌿", "🎯", "🚗", "☀️", "🌧️"];
const COLORS = [
  "bg-indigo-500/20",
  "bg-red-500/20",
  "bg-emerald-500/20",
  "bg-pink-500/20",
  "bg-blue-500/20",
  "bg-amber-500/20",
  "bg-orange-500/20",
  "bg-purple-500/20",
  "bg-cyan-500/20",
  "bg-teal-500/20",
  "bg-violet-500/20",
  "bg-green-500/20",
];

function hashString(value: string): number {
  return value.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

export function getPlaylistStyle(id: string): { emoji: string; color: string } {
  const hash = hashString(id);
  return {
    emoji: EMOJIS[hash % EMOJIS.length],
    color: COLORS[hash % COLORS.length],
  };
}
