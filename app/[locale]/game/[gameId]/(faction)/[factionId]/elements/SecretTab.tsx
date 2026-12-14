import { CSSProperties, Fragment, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import {
  SheetFrame,
  SheetList,
} from "../../../../../../../src/components/PickerSheet/PickerSheet";
import { useViewOnly } from "../../../../../../../src/context/dataHooks";
import { useAllFactionColors } from "../../../../../../../src/context/factionDataHooks";
import { useCompleteOrderedFactionIds } from "../../../../../../../src/context/gameDataHooks";
import {
  useObjective,
  useObjectives,
} from "../../../../../../../src/context/objectiveDataHooks";
import { useDataUpdate } from "../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../src/util/api/events";
import {
  KeyRow,
  LedgerPage,
  LedgerRow,
  PageText,
  SectionLabel,
  stagePoints,
  usePlayerName,
} from "./Ledger";
import ledger from "./Ledger.module.scss";

// A player can hold up to five scored secrets: 3 normally, 1 from Obsidian,
// and 1 from Classified Document Leaks.
const MAX_SECRETS = 5;

// One of your scored secrets: what it asks, and an Unscore.
function SecretPage({
  factionId,
  objectiveId,
  onClose,
}: {
  factionId: FactionId;
  objectiveId: ObjectiveId;
  onClose: () => void;
}) {
  const intl = useIntl();
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const objective = useObjective(objectiveId);
  if (!objective) {
    return null;
  }
  const kind = intl.formatMessage({
    id: "CGZwXC",
    description: "Heading above the secret objectives a player can score.",
    defaultMessage: "Secret",
  });
  return (
    <LedgerPage title={objective.name} onClose={onClose}>
      <PageText>
        <span className={ledger.Dim}>
          {stagePoints(objective, intl, kind)}
        </span>
        <span>
          <FormattedDescription description={objective.description} />
        </span>
      </PageText>
      <div className={ledger.List}>
        <button
          type="button"
          className={ledger.Action}
          disabled={viewOnly}
          onClick={() => {
            dataUpdate(Events.UnscoreObjectiveEvent(factionId, objective.id));
            onClose();
          }}
        >
          <FormattedMessage
            id="neonUnscore"
            description="Button that takes back a scored objective."
            defaultMessage="Unscore"
          />
        </button>
      </div>
    </LedgerPage>
  );
}

// Choose a secret to score: every secret nobody has scored yet.
function ScoreSecretPage({
  factionId,
  onClose,
}: {
  factionId: FactionId;
  onClose: () => void;
}) {
  const dataUpdate = useDataUpdate();
  const objectives = useObjectives();
  const title = (
    <FormattedMessage
      id="zlpl9F"
      description="Message telling a player to score a secret objective."
      defaultMessage="Score Secret Objective"
    />
  );
  const items = Object.values(objectives)
    .filter((obj) => obj.type === "SECRET" && (obj.scorers ?? []).length === 0)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((obj) => ({
      id: obj.id,
      label: obj.name,
      searchText: obj.name,
      secondary: <FormattedDescription description={obj.description} />,
    }));
  return (
    <SheetFrame title={title} onClose={onClose} tall>
      <SheetList
        items={items}
        onSelect={(id) => {
          dataUpdate(Events.ScoreObjectiveEvent(factionId, id));
          onClose();
        }}
      />
    </SheetFrame>
  );
}

// Secrets: yours by name, a row to score another, everyone else as counts.
export function SecretTab({ factionId }: { factionId: FactionId }) {
  const objectives = useObjectives();
  const order = useCompleteOrderedFactionIds("SPEAKER");
  const colors = useAllFactionColors();
  const viewOnly = useViewOnly();
  const name = usePlayerName();
  const [open, setOpen] = useState<ObjectiveId | "score">();

  const secrets = Object.values(objectives)
    .filter((obj) => obj.type === "SECRET")
    .sort((a, b) => a.name.localeCompare(b.name));
  const mine = secrets.filter((obj) =>
    (obj.scorers ?? []).includes(factionId),
  );
  const countFor = (id: FactionId) =>
    secrets.filter((obj) => (obj.scorers ?? []).includes(id)).length;
  const others = order.filter((id) => id !== factionId);

  return (
    <section className={ledger.Section}>
      <SectionLabel color="var(--neon-pink)">
        <FormattedMessage
          id="QrrIrN"
          description="The title of secret objectives."
          defaultMessage="Secrets"
        />
      </SectionLabel>
      {mine.map((obj) => (
        <LedgerRow
          key={obj.id}
          mark
          lit
          title={obj.name}
          detail={<FormattedDescription description={obj.description} />}
          onClick={() => setOpen(obj.id)}
        />
      ))}
      {mine.length < MAX_SECRETS && !viewOnly ? (
        <LedgerRow
          title={
            <span className={ledger.Quiet}>
              <FormattedMessage
                id="neonScoreASecret"
                description="Row that opens the list of secret objectives to score one."
                defaultMessage="Score a secret"
              />
            </span>
          }
          onClick={() => setOpen("score")}
        />
      ) : null}
      {others.length > 0 ? (
        <KeyRow
          label={
            <FormattedMessage
              id="neonSecretsOthers"
              description="Key of the row listing how many secret objectives each other player has scored."
              defaultMessage="Others"
            />
          }
        >
          {others.map((id, index) => (
            <Fragment key={id}>
              {index > 0 ? <span className={ledger.Sep}> · </span> : null}
              <span
                className={ledger.Count}
                style={{ "--fc": colors[id]?.color } as CSSProperties}
              >
                {name(id)} <em>{countFor(id)}</em>
              </span>
            </Fragment>
          ))}
        </KeyRow>
      ) : null}
      {open === "score" ? (
        <ScoreSecretPage
          factionId={factionId}
          onClose={() => setOpen(undefined)}
        />
      ) : open ? (
        <SecretPage
          factionId={factionId}
          objectiveId={open}
          onClose={() => setOpen(undefined)}
        />
      ) : null}
    </section>
  );
}
