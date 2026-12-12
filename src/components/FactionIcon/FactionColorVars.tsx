"use client";

import { useAllFactionColors } from "../../context/factionDataHooks";

// Publishes each faction's player colour as --emblem on its emblems, so
// FactionIcon can draw in the right colour without subscribing per icon.
export default function FactionColorVars() {
  const colors = useAllFactionColors();
  const rules = Object.entries(colors)
    .map(([factionId, color]) => {
      const id = factionId.replace(/["\\]/g, "\\$&");
      return `[data-faction="${id}"]{--emblem:${color?.color}}`;
    })
    .join("");
  if (!rules) {
    return null;
  }
  return <style>{rules}</style>;
}
