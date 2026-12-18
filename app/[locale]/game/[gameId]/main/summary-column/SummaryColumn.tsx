"use client";

import dynamic from "next/dynamic";
import { CSSProperties, use } from "react";
import { FormattedMessage } from "react-intl";
import FactionComponents from "../../../../../../src/components/FactionComponents/FactionComponents";
import PassedLaws from "../../../../../../src/components/PassedLaws/PassedLaws";
import { SettingsContext } from "../../../../../../src/context/contexts";
import { useOptions } from "../../../../../../src/context/dataHooks";
import {
  useFactionColors,
  useIsFactionPassed,
  useNumFactions,
} from "../../../../../../src/context/factionDataHooks";
import {
  FactionOrdering,
  useActiveFactionId,
  useCompleteOrderedFactionIds,
} from "../../../../../../src/context/gameDataHooks";
import {
  useFinalPhase,
  usePhase,
} from "../../../../../../src/context/stateDataHooks";
import Conditional from "../../../../../../src/components/Conditional/Conditional";
import {
  FactionCCSummary,
  FactionSummaryBody,
  FactionVPCompact,
  useShowsObjectiveSummary,
} from "../../../../../../src/FactionSummary";
import { StaticFactionTimer } from "../../../../../../src/Timer";
import { SummaryLabel } from "../../../../../../src/util/settings";
import { rem } from "../../../../../../src/util/util";
import styles from "./SummaryColumn.module.scss";
import FactionLabel from "../../../../../../src/components/FactionLabel/FactionLabel";

const FactionPanel = dynamic(
  () => import("../../../../../../src/components/FactionPanel"),
  {
    loading: () => <div className="popupIcon">&#x24D8;</div>,
    ssr: false,
  },
);

export default function SummaryColumn() {
  const phase = usePhase();
  const numFactions = useNumFactions();
  const finalPhase = useFinalPhase();

  let order: FactionOrdering = "SPEAKER";
  let tieBreak: FactionOrdering = "SPEAKER";
  if (phase === "END") {
    order = "VICTORY_POINTS";
    tieBreak =
      finalPhase === "ACTION" || finalPhase === "STATUS"
        ? "INITIATIVE"
        : "SPEAKER";
  }

  const orderedFactionIds = useCompleteOrderedFactionIds(order, tieBreak);

  // During setup the starting-component cards are in speaker order and carry
  // the speaker token, so the column would only repeat them.
  if (phase === "SETUP") {
    return null;
  }

  let title = (
    <FormattedMessage
      id="L4UH+0"
      description="An ordering of factions based on the speaker."
      defaultMessage="Speaker Order"
    />
  );
  switch (order) {
    case "VICTORY_POINTS":
      title = (
        <FormattedMessage
          id="KiioBO"
          description="An ordering of factions based on end game scoring."
          defaultMessage="Final Score"
        />
      );
      break;
  }

  return (
    <div
      className={`${styles.SummaryColumn} ${numFactions > 6 ? styles.dense : ""}`}
      data-part="summary-column"
      style={{
        gap: numFactions < 8 ? rem(8) : rem(4),
        paddingTop: undefined, // numFactions === 8 ? rem(48) : undefined,
      }}
    >
      <span className="nf" aria-hidden>
        <i />
      </span>
      <h3 className={`${styles.Heading} nfTab`}>{title}</h3>

      {orderedFactionIds.map((factionId) => {
        return <FactionDiv key={factionId} factionId={factionId} />;
      })}
      <PassedLaws />
    </div>
  );
}

function FactionDiv({ factionId }: { factionId: FactionId }) {
  const colors = useFactionColors(factionId);
  const isPassed = useIsFactionPassed(factionId);
  const options = useOptions();
  const phase = usePhase();
  const activeFactionId = useActiveFactionId();
  const { settings } = use(SettingsContext);
  const showsObjectives = useShowsObjectiveSummary();

  const fadeFaction = phase !== "END" && isPassed;
  const isActive = phase !== "END" && activeFactionId === factionId;

  return (
    <div
      className={`${styles.Row} ${isActive ? styles.active : ""}`}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <div
        className={styles.Main}
        style={{ opacity: fadeFaction ? 0.55 : undefined }}
      >
        <div className={styles.RowHead}>
          <FactionSummaryLabel
            factionId={factionId}
            options={options}
            label={settings["fs-left-label"]}
          />
          {/* The list is in speaker order, so the first row is the speaker. */}
          <span className={styles.RowRight}>
            <FactionSummaryLabel
              factionId={factionId}
              options={options}
              label={settings["fs-right-label"]}
            />
          </span>
        </div>
        <FactionSummaryBody factionId={factionId} />
      </div>
      <Conditional appSection="COMMAND_COUNTERS">
        <FactionCCSummary factionId={factionId} />
      </Conditional>
      {showsObjectives ? (
        <div style={{ opacity: fadeFaction ? 0.55 : undefined }}>
          <FactionVPCompact factionId={factionId} />
        </div>
      ) : null}
    </div>
  );
}

// "Player · Faction": the player's own name when one is set, then the faction
// in its colour. Without a player name it is just the faction.
function FactionRowName({
  factionId,
  options,
}: {
  factionId: FactionId;
  options: Options;
}) {
  const phase = usePhase();
  return (
    <div className={styles.Name}>
      <FactionLabel
        factionId={factionId}
        iconSize={22}
        className={styles.Label}
      />
      {/* Nothing to look up while picking strategy cards. Otherwise the
          emblem and name open the faction panel (no "i" key on player
          lists): the panel's trigger is stretched over them. */}
      {phase === "STRATEGY" ? null : (
        <span className={styles.PanelKey}>
          <FactionPanel factionId={factionId} options={options} />
        </span>
      )}
    </div>
  );
}

function FactionSummaryLabel({
  factionId,
  options,
  label,
}: {
  factionId: FactionId;
  options: Options;
  label: SummaryLabel;
}) {
  const activeFactionId = useActiveFactionId();
  const isActive = activeFactionId === factionId;
  switch (label) {
    case "NONE":
      return null;
    case "NAME":
      return <FactionRowName factionId={factionId} options={options} />;
    case "TIMER":
      return (
        <StaticFactionTimer
          active={false}
          factionId={factionId}
          style={{ fontSize: "1rem" }}
        />
      );
    case "VPS":
      return (
        <>
          <FactionComponents.VPs factionId={factionId} /> VPs
        </>
      );
  }
}
