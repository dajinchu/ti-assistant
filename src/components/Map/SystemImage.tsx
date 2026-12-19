import { validSystemNumber } from "../../util/map";
import { Optional } from "../../util/types/types";
import styles from "./GameMap.module.scss";
import PlanetOverlay, { OverlayDetails } from "./PlanetOverlay";
import { useSystem } from "../../context/dataHooks";
import SystemInfo from "./SystemInfo";
import SystemTileArt from "./SystemTileArt";

function getRotationClass(key: string) {
  switch (key) {
    case "rotateSixty":
      return styles.rotateSixty;
    case "rotateOneTwenty":
      return styles.rotateOneTwenty;
    case "rotateOneEighty":
      return styles.rotateOneEighty;
    case "rotateTwoForty":
      return styles.rotateTwoForty;
    case "rotateThreeHundred":
      return styles.rotateThreeHundred;
  }
  return undefined;
}

function getRotationClassFromNumber(key: number) {
  switch (key) {
    case 1:
      return styles.rotateSixty;
    case 2:
      return styles.rotateOneTwenty;
    case 3:
      return styles.rotateOneEighty;
    case 4:
      return styles.rotateTwoForty;
    case 5:
      return styles.rotateThreeHundred;
  }
  return undefined;
}

// An empty map slot: a flat-topped hexagon drawn as a dim line (no fill).
export function EmptyHex() {
  return (
    <svg
      className={styles.EmptyHex}
      viewBox="-1 -1 102 88.6"
      preserveAspectRatio="xMidYMid meet"
      aria-label="System Tile"
      role="img"
    >
      <polygon points="25,0 75,0 100,43.3 75,86.6 25,86.6 0,43.3" />
    </svg>
  );
}

export default function SystemImage({
  onClick,
  overlayDetails,
  planets,
  systems,
  selectable,
  systemNumber,
}: {
  onClick?: (systemId: string) => void;
  overlayDetails: OverlayDetails;
  planets: Partial<Record<PlanetId, Planet>>;
  systems?: Partial<Record<SystemId, System>>;
  selectable?: boolean;
  systemNumber: Optional<string>;
}) {
  let system = useSystem(systemNumber as SystemId);
  if (systems) {
    system = systems[systemNumber as SystemId];
  }
  if (!systemNumber || systemNumber === "0") {
    return <EmptyHex />;
  }

  if (system && system.purged) {
    return null;
  }

  // Systems with a rotation applied to them.
  if (systemNumber.split(":").length > 1) {
    const classNames = getRotationClass(systemNumber.split(":")[0] ?? "");
    const actualSystemNumber = systemNumber.split(":")[1] ?? "";
    return (
      <div
        className={`flexRow ${classNames}`}
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          cursor: selectable ? "pointer" : undefined,
          opacity: onClick && !selectable ? 0.25 : undefined,
        }}
      >
        <SystemTileArt systemNumber={actualSystemNumber} />
        <PlanetOverlay
          details={overlayDetails}
          planets={planets}
          systemNumber={systemNumber}
        />
      </div>
    );
  }

  if (!validSystemNumber(systemNumber)) {
    return <EmptyHex />;
  }

  let classNames: Optional<string> = "";
  if (systemNumber.includes("A") && systemNumber.split("A").length > 1) {
    classNames = getRotationClassFromNumber(
      parseInt(systemNumber.split("A")[1] ?? "0"),
    );
    systemNumber = `${systemNumber.split("A")[0] ?? ""}A`;
  }
  if (systemNumber.includes("B") && systemNumber.split("B").length > 1) {
    classNames = getRotationClassFromNumber(
      parseInt(systemNumber.split("B")[1] ?? "0"),
    );
    systemNumber = `${systemNumber.split("B")[0] ?? ""}B`;
  }

  return (
    <div
      className={`flexRow systemHover ${classNames}`}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        cursor: selectable ? "pointer" : undefined,
        opacity: onClick && !selectable ? 0.25 : undefined,
      }}
      onClick={() => {
        if (!onClick || !systemNumber) {
          return;
        }
        onClick(systemNumber);
      }}
    >
      <SystemTileArt
        systemNumber={systemNumber}
        priority={
          systemNumber === "299" ||
          systemNumber === "18" ||
          systemNumber === "112" ||
          systemNumber === "82A"
        }
      />
      <PlanetOverlay
        details={overlayDetails}
        planets={planets}
        systemNumber={systemNumber}
      />
      {classNames ? null : <SystemInfo systemNumber={systemNumber} />}
    </div>
  );
}
