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
  useSpeaker,
} from "../../../../../../src/context/stateDataHooks";
import { FactionSummary } from "../../../../../../src/FactionSummary";
import { StaticFactionTimer } from "../../../../../../src/Timer";
import { SummaryLabel } from "../../../../../../src/util/settings";
import { rem } from "../../../../../../src/util/util";
import styles from "./SummaryColumn.module.scss";
import FactionIcon from "../../../../../../src/components/FactionIcon/FactionIcon";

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
      className={styles.SummaryColumn}
      style={{
        gap: numFactions < 8 ? rem(8) : rem(4),
        paddingTop: undefined, // numFactions === 8 ? rem(48) : undefined,
      }}
    >
      {numFactions < 8 ? <h3 className={styles.Heading}>{title}</h3> : null}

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
  const speaker = useSpeaker();
  const activeFactionId = useActiveFactionId();
  const { settings } = use(SettingsContext);

  const fadeFaction = phase !== "END" && isPassed;
  const isActive = phase !== "END" && activeFactionId === factionId;

  return (
    <div
      className={`${styles.Row} ${isActive ? styles.active : ""}`}
      style={{ "--fc": colors.color } as CSSProperties}
    >
      <div
        className={styles.RowHead}
        style={{ opacity: fadeFaction ? 0.55 : undefined }}
      >
        <FactionSummaryLabel
          factionId={factionId}
          options={options}
          label={settings["fs-left-label"]}
        />
        {speaker === factionId && phase !== "END" ? (
          <span className={styles.Tag}>
            <FormattedMessage
              id="knjCH0"
              description="The title of the player that has the Speaker token."
              defaultMessage="Speaker"
            />
          </span>
        ) : null}
        <span className={styles.RowRight}>
          <FactionSummaryLabel
            factionId={factionId}
            options={options}
            label={settings["fs-right-label"]}
          />
        </span>
      </div>
      <div
        className={styles.RowBody}
        style={{ filter: fadeFaction ? "brightness(0.6)" : undefined }}
      >
        <FactionSummary factionId={factionId} />
      </div>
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
      return (
        <div
          className="flexRow"
          style={{
            gap: "0.25rem",
            fontFamily: isActive ? "var(--main-font)" : undefined,
          }}
        >
          <FactionIcon factionId={factionId} size={16} />
          <FactionComponents.Name factionId={factionId} />
          <FactionPanel factionId={factionId} options={options} />
        </div>
      );
    case "TIMER":
      return (
        <StaticFactionTimer
          active={false}
          factionId={factionId}
          style={{
            fontFamily: isActive ? "var(--main-font)" : undefined,
          }}
          width={isActive ? 84 : 72}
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
