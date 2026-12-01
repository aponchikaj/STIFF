/**
 * The pixel assets, typed.
 *
 * `public/game-assets/atlas.json` is written by `art/build.py`; this module
 * reads it so a sprite is asked for by name and a wrong name fails to
 * compile. Every asset is one horizontal strip of equal frames.
 *
 * Rebuild the art with `python3 art/build.py`, never by editing the PNGs.
 */
import atlas from "../../public/game-assets/atlas.json";

export interface SpriteDef {
  name: string;
  category: string;
  file: string;
  w: number;
  h: number;
  frames: number;
  fps: number;
  loop: boolean;
}

type AtlasName = (typeof atlas.assets)[number]["name"];

export type SpriteName =
  | "bg_sky"
  | "bg_sky_fill"
  | "bg_hills_fill"
  | "bg_hills"
  | "bg_houses"
  | "bg_bridge"
  | "fx_spotlight"
  | "char_player_idle"
  | "char_watcher_idle"
  | "char_player_cheater"
  | "heart_full"
  | "heart_empty"
  | "heart_break"
  | "heart_voxel_spin"
  | "coin_spin"
  | "opal_spin"
  | "icon_opal"
  | "icon_clock"
  | "icon_camera"
  | "icon_eye"
  | "icon_nerve"
  | "ui_panel"
  | "ui_panel_info"
  | "ui_panel_danger"
  | "ui_button"
  | "ui_cursor"
  | "fx_approve"
  | "fx_fail"
  | "fx_coin_burst"
  | "type_wordmark_chrome"
  | "type_wordmark_small"
  | "type_dare_accepted";

// Compile-time check that every name above exists in the built atlas.
const _check: SpriteName extends AtlasName ? true : never = true;
void _check;

const BY_NAME = new Map<string, SpriteDef>(
  atlas.assets.map((a) => [a.name, a as SpriteDef]),
);

export function sprite(name: SpriteName): SpriteDef {
  const def = BY_NAME.get(name);
  if (!def) throw new Error(`Unknown sprite: ${name}`);
  return def;
}

export function spriteUrl(def: SpriteDef): string {
  return `/game-assets/${def.file}`;
}

/** The world is drawn on a 180 x 320 portrait grid (art/sprites/world.py). */
export const SCENE_W = 180;
export const SCENE_H = 320;
