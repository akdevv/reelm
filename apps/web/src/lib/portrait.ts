import { createAvatar } from "@dicebear/core";
import * as notionists from "@dicebear/notionists";
import * as notionistsNeutral from "@dicebear/notionists-neutral";

/** Warm background colours from the palette. */
const GROUNDS = ["ffb27a", "ff8340", "f2c38b", "d9572a", "2a2a2a"];

/** FNV-1a: a small, stable hash, so a handle always gets the same face. */
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const cache = new Map<string, string>();

/**
 * A drawn portrait for someone without a photo. Style and face come from the handle, so
 * they never change for one person. Drawn in the browser.
 */
export function portrait(seed: string) {
  let uri = cache.get(seed);
  if (!uri) {
    const style = hash(seed) % 2 ? notionistsNeutral : notionists;
    uri = createAvatar(style, { seed, backgroundColor: GROUNDS }).toDataUri();
    cache.set(seed, uri);
  }
  return uri;
}
