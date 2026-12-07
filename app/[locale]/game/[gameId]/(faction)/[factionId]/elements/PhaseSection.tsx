import { FormattedMessage } from "react-intl";
import { FactionCCSummary } from "../../../../../../../src/FactionSummary";
import Conditional from "../../../../../../../src/components/Conditional/Conditional";
import { usePhase } from "../../../../../../../src/context/stateDataHooks";
import styles from "./Turn.module.scss";
import FactionEndPhase from "./FactionEndPhase";
import FactionActionPhase from "./FactionActionPhase";
import FactionAgendaPhase from "./FactionAgendaPhase";
import FactionSetupPhase from "./FactionSetupPhase";
import FactionStatusPhase from "./FactionStatusPhase";
import FactionStrategyPhase from "./FactionStrategyPhase";

export default function PhaseSection({ factionId }: { factionId: FactionId }) {
  const phase = usePhase();

  let phaseContent = null;
  switch (phase) {
    case "SETUP":
      phaseContent = <FactionSetupPhase factionId={factionId} />;
      break;
    case "STRATEGY":
      phaseContent = <FactionStrategyPhase factionId={factionId} />;
      break;
    case "ACTION":
      phaseContent = <FactionActionPhase factionId={factionId} />;
      break;
    case "STATUS":
      phaseContent = <FactionStatusPhase factionId={factionId} />;
      break;
    case "AGENDA":
      phaseContent = <FactionAgendaPhase factionId={factionId} />;
      break;
    case "END":
      phaseContent = <FactionEndPhase factionId={factionId} />;
      break;
  }

  return (
    <div className="flexColumn largeFont" style={{ gap: "0.75rem" }}>
      {phaseContent}
      <Conditional appSection="COMMAND_COUNTERS">
        <div className={styles.Tokens}>
          <FormattedMessage
            id="x+prCn"
            description="Tokens used to perform tactical and strategic actions."
            defaultMessage="Command Tokens"
          />
          <FactionCCSummary factionId={factionId} />
        </div>
      </Conditional>
    </div>
  );
}
