import { useIntl } from "react-intl";
import { FormattedMessage } from "react-intl";
import InauguralSplice from "../../../../../../../src/components/StartingComponents/InauguralSplice";
import RapidMobilization from "../../../../../../../src/components/StartingComponents/RapidMobilization";
import StartingComponents from "../../../../../../../src/components/StartingComponents/StartingComponents";
import { useOptions } from "../../../../../../../src/context/dataHooks";
import { useOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import FinishPhaseButton from "./FinishPhaseButton";
import styles from "./SetupPhase.module.scss";
import SetupFactionCard from "./SetupFactionCard";
import SetupSteps from "./SetupSteps";
import StageOneObjectives from "./StageOneObjectives";

export { setupPhaseComplete } from "./setupStatus";

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className={styles.SectionTitle}>{children}</h3>;
}

function FactionSection({
  section,
  title,
}: {
  section: Section;
  title: React.ReactNode;
}) {
  const orderedFactionIds = useOrderedFactionIds("SPEAKER");
  return (
    <div className={styles.Section}>
      <SectionTitle>{title}</SectionTitle>
      <div className={styles.FactionGrid}>
        {orderedFactionIds.map((factionId) => (
          <SetupFactionCard
            key={factionId}
            factionId={factionId}
            showReady={section === "STARTING COMPONENTS"}
          >
            <SetupPhaseSections factionId={factionId} section={section} />
          </SetupFactionCard>
        ))}
      </div>
    </div>
  );
}

type Section =
  "STARTING COMPONENTS" | "INAUGURAL SPLICE" | "RAPID MOBILIZATION";

export default function SetupPhase() {
  const options = useOptions();
  const intl = useIntl();

  return (
    <>
      <SetupSteps intl={intl} />
      <div className={`flexColumn ${styles.MainColumn}`}>
        <div className={styles.MainContent}>
          <FactionSection
            section="STARTING COMPONENTS"
            title={
              <FormattedMessage
                id="rlGbdz"
                description="A label for a section of components that a faction starts with."
                defaultMessage="Starting Components"
              />
            }
          />
          {options.expansions.includes("TWILIGHTS FALL") &&
          !options.hide?.includes("TECHS") ? (
            <FactionSection
              section="INAUGURAL SPLICE"
              title={
                <FormattedMessage
                  id="fHRZ5N"
                  description="A step in the setup phase: The inaugural splice."
                  defaultMessage="Inaugural Splice"
                />
              }
            />
          ) : null}
          {options.events?.includes("Rapid Mobilization") ? (
            <FactionSection
              section="RAPID MOBILIZATION"
              title={
                <FormattedMessage
                  id="Events.Rapid Mobilization.Title"
                  description="Title of Event: Rapid Mobilization"
                  defaultMessage="Rapid Mobilization"
                />
              }
            />
          ) : null}
          <StageOneObjectives />
          <FinishPhaseButton />
        </div>
      </div>
    </>
  );
}

function SetupPhaseSections({
  factionId,
  section,
}: {
  factionId: FactionId;
  section: Section;
}) {
  switch (section) {
    case "STARTING COMPONENTS":
      return <StartingComponents factionId={factionId} variant="card" />;
    case "INAUGURAL SPLICE":
      return <InauguralSplice factionId={factionId} />;
    case "RAPID MOBILIZATION":
      return <RapidMobilization factionId={factionId} />;
  }
}
