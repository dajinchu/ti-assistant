import type { PlanetPanelView } from "../components/PlanetModal/PlanetPanel";

export const DEFAULT_SETTINGS: Settings = {
  "display-objective-description": false,
  "group-techs-by-faction": false,
  "planet-panel-view": "CLASSIC",
  "show-turn-timer": true,
  // Map (per device)
  "map-tiles": "VECTOR",
  // Turn Alert Settings (per device)
  "turn-chime-enabled": false,
  "turn-chime-minutes": 3,
  "turn-countdown-enabled": false,
  "turn-countdown-minutes": 5,
  "turn-countdown-seconds": 15,
  "turn-alert-volume": 70,
  // Faction Summary Settings
  "fs-tech-summary-display": "NUMBER+ICON",
  "fs-left": "TECHS",
  "fs-center": "OBJECTIVES",
  "fs-right": "PLANETS",
  "fs-left-label": "NAME",
  "fs-right-label": "TIMER",
} as const;

export interface Settings {
  "display-objective-description": boolean;
  "group-techs-by-faction": boolean;
  "planet-panel-view": PlanetPanelView;
  "show-turn-timer": boolean;
  "map-tiles": MapTiles;
  "turn-chime-enabled": boolean;
  "turn-chime-minutes": number;
  "turn-countdown-enabled": boolean;
  "turn-countdown-minutes": number;
  "turn-countdown-seconds": number;
  "turn-alert-volume": number;
  "fs-tech-summary-display": TechSummaryDisplay;
  "fs-left": SummarySection;
  "fs-center": SummarySection;
  "fs-right": SummarySection;
  "fs-left-label": SummaryLabel;
  "fs-right-label": SummaryLabel;
}

// How system tiles are drawn on the map: vector line art or the tile artwork.
export type MapTiles = "VECTOR" | "ARTWORK";

export type TechSummaryDisplay =
  | "NONE"
  | "NUMBER+ICON+TREE"
  | "NUMBER+ICON"
  | "NUMBER+TREE"
  | "ICON+TREE"
  | "TREE";

export type SummarySection =
  | "NONE"
  | "TECHS"
  | "OBJECTIVES"
  | "PLANETS"
  | "TIMER";

export type SummaryLabel = "NONE" | "NAME" | "TIMER" | "VPS";
