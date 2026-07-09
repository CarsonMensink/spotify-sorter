import assert from "node:assert/strict";
import test from "node:test";

import { removeTrackFromSourceState } from "../src/lib/sort-state.mjs";

const tracks = [
  { id: "track-1", title: "One" },
  { id: "track-2", title: "Two" },
  { id: "track-3", title: "Three" },
];

test("removes a discarded track from the local source queue", () => {
  const nextState = removeTrackFromSourceState(tracks, "track-2", 3);

  assert.deepEqual(
    nextState.tracks.map((track) => track.id),
    ["track-1", "track-3"],
  );
});

test("decrements source count after Spotify removes a liked song", () => {
  const nextState = removeTrackFromSourceState(tracks, "track-2", 3);

  assert.equal(nextState.sourceTrackCount, 2);
});

test("does not decrement source count below zero", () => {
  const nextState = removeTrackFromSourceState([], "track-2", 0);

  assert.equal(nextState.sourceTrackCount, 0);
});
