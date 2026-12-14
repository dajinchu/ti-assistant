import { Fragment, useState } from "react";
import { FormattedMessage } from "react-intl";
import FormattedDescription from "../../../../../../../src/components/FormattedDescription/FormattedDescription";
import { useViewOnly } from "../../../../../../../src/context/dataHooks";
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
  PageText,
  PickRow,
  SectionLabel,
  Who,
} from "./Ledger";
import ledger from "./Ledger.module.scss";
import { SUPPORT, setSupportGiven, supportReceiver } from "./notes";

const CUSTODIANS = "Custodians Token";
const IMPERIAL = "Imperial Point";
const COVERED: string[] = [CUSTODIANS, IMPERIAL, SUPPORT];

type Page = "support" | "custodians" | "imperial";

function None() {
  return <span className={ledger.Quiet}>&mdash;</span>;
}

function SupportTitle() {
  return (
    <FormattedMessage
      id="Objectives.Support for the Throne.Title"
      description="Title of Objective: Support for the Throne"
      defaultMessage="Support for the Throne"
    />
  );
}

// Support for the Throne: who holds yours (one pick), and whose you hold.
function SupportPage({
  factionId,
  others,
  onClose,
}: {
  factionId: FactionId;
  others: FactionId[];
  onClose: () => void;
}) {
  const dataUpdate = useDataUpdate();
  const support = useObjective(SUPPORT);
  const givenTo = supportReceiver(support, factionId);
  const between: [FactionId, FactionId][] = [];
  for (const giver of others) {
    const receiver = supportReceiver(support, giver);
    if (receiver && receiver !== factionId) {
      between.push([giver, receiver]);
    }
  }
  return (
    <LedgerPage title={<SupportTitle />} onClose={onClose}>
      <PageText>
        <span className={ledger.Dim}>
          <FormattedMessage
            id="neonSupportExplain"
            description="Under the Support for the Throne title: what the promissory note does."
            defaultMessage="Your promissory note: +1 point to whoever holds it."
          />
        </span>
      </PageText>
      <SectionLabel color="var(--neon-dim)">
        <FormattedMessage
          id="neonSupportHeldBy"
          description="Heading above the players who could hold the viewer's Support for the Throne."
          defaultMessage="Yours is held by"
        />
      </SectionLabel>
      <div className={ledger.List}>
        {others.map((id) => (
          <PickRow
            key={id}
            factionId={id}
            on={givenTo === id}
            onClick={() => {
              setSupportGiven(dataUpdate, support, factionId, id);
              onClose();
            }}
          />
        ))}
        <PickRow
          on={!givenTo}
          label={
            <FormattedMessage
              id="neonSupportNoOne"
              description="Choice for nobody holding the viewer's Support for the Throne."
              defaultMessage="No one (still yours)"
            />
          }
          onClick={() => {
            setSupportGiven(dataUpdate, support, factionId, undefined);
            onClose();
          }}
        />
      </div>
      <SectionLabel color="var(--neon-dim)">
        <FormattedMessage
          id="neonSupportYouHold"
          description="Heading above the players whose Support for the Throne the viewer may hold."
          defaultMessage="You hold"
        />
      </SectionLabel>
      <div className={ledger.List}>
        {others.map((id) => {
          const held = supportReceiver(support, id) === factionId;
          return (
            <PickRow
              key={id}
              factionId={id}
              on={held}
              onClick={() =>
                setSupportGiven(
                  dataUpdate,
                  support,
                  id,
                  held ? undefined : factionId,
                )
              }
            />
          );
        })}
      </div>
      {between.length > 0 ? (
        <PageText>
          {between.map(([giver, receiver]) => (
            <span key={giver}>
              <FormattedMessage
                id="neonSupportBetween"
                description="Read-only line: one player holds another player's Support for the Throne."
                defaultMessage="{holder} holds {giver}'s"
                values={{
                  holder: <Who factionId={receiver} />,
                  giver: <Who factionId={giver} />,
                }}
              />
            </span>
          ))}
        </PageText>
      ) : null}
    </LedgerPage>
  );
}

// Custodians: one holder. The old holder loses it as the new one scores it,
// same events as the token on the main screen.
function CustodiansPage({
  order,
  onClose,
}: {
  order: FactionId[];
  onClose: () => void;
}) {
  const dataUpdate = useDataUpdate();
  const custodians = useObjective(CUSTODIANS);
  if (!custodians) {
    return null;
  }
  const holder = (custodians.scorers ?? [])[0];
  const pick = (id: FactionId | undefined) => {
    if (holder && holder !== id) {
      dataUpdate(Events.UnscoreObjectiveEvent(holder, CUSTODIANS));
    }
    if (id && id !== holder) {
      dataUpdate(Events.ScoreObjectiveEvent(id, CUSTODIANS));
    }
    onClose();
  };
  return (
    <LedgerPage title={custodians.name} onClose={onClose}>
      {custodians.description ? (
        <PageText>
          <span className={ledger.Dim}>
            <FormattedDescription description={custodians.description} />
          </span>
        </PageText>
      ) : null}
      <SectionLabel color="var(--neon-dim)">
        <FormattedMessage
          id="neonHeldBy"
          description="Heading above the players who could hold a token such as the Custodians token."
          defaultMessage="Held by"
        />
      </SectionLabel>
      <div className={ledger.List}>
        {order.map((id) => (
          <PickRow
            key={id}
            factionId={id}
            on={holder === id}
            onClick={() => pick(id)}
          />
        ))}
        <PickRow
          on={!holder}
          label={
            <FormattedMessage
              id="neonNoOne"
              description="Choice for nobody holding a token."
              defaultMessage="No one"
            />
          }
          onClick={() => pick(undefined)}
        />
      </div>
    </LedgerPage>
  );
}

// Imperial points: any number, one at a time, for the viewer.
function ImperialPage({
  factionId,
  order,
  onClose,
}: {
  factionId: FactionId;
  order: FactionId[];
  onClose: () => void;
}) {
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();
  const imperial = useObjective(IMPERIAL);
  if (!imperial) {
    return null;
  }
  const scorers = imperial.scorers ?? [];
  const countFor = (id: FactionId) => scorers.filter((s) => s === id).length;
  const count = countFor(factionId);
  const theirs = order.filter((id) => id !== factionId && countFor(id) > 0);
  return (
    <LedgerPage title={imperial.name} onClose={onClose}>
      <div className={ledger.CounterRow}>
        <Who factionId={factionId} />
        <div className={ledger.Counter}>
          <button
            type="button"
            aria-label="-"
            disabled={viewOnly || count === 0}
            onClick={() =>
              dataUpdate(Events.UnscoreObjectiveEvent(factionId, IMPERIAL))
            }
          >
            &minus;
          </button>
          <span className={ledger.CounterValue}>{count}</span>
          <button
            type="button"
            aria-label="+"
            disabled={viewOnly}
            onClick={() =>
              dataUpdate(Events.ScoreObjectiveEvent(factionId, IMPERIAL))
            }
          >
            +
          </button>
        </div>
      </div>
      {theirs.length > 0 ? (
        <div className={ledger.List}>
          {theirs.map((id) => (
            <div key={id} className={ledger.CounterRow}>
              <Who factionId={id} />
              <span className={ledger.CounterValue}>{countFor(id)}</span>
            </div>
          ))}
        </div>
      ) : null}
    </LedgerPage>
  );
}

// Other points: Support for the Throne in words, Custodians and Imperial
// holders, and anything else scored (relics, agendas…). Rows open pages to
// fix them.
export default function OtherVPs({ factionId }: { factionId: FactionId }) {
  const objectives = useObjectives();
  const support = useObjective(SUPPORT);
  const custodians = useObjective(CUSTODIANS);
  const imperial = useObjective(IMPERIAL);
  const order = useCompleteOrderedFactionIds("SPEAKER");
  const [open, setOpen] = useState<Page>();
  const others = order.filter((id) => id !== factionId);

  const givenTo = supportReceiver(support, factionId);
  const heldFrom = others.filter(
    (id) => supportReceiver(support, id) === factionId,
  );
  const custodian = (custodians?.scorers ?? [])[0];
  const imperialScorers = imperial?.scorers ?? [];
  const imperialCounts = order
    .map((id) => [id, imperialScorers.filter((s) => s === id).length] as const)
    .filter(([, n]) => n > 0);
  // Anything else that has been scored, such as relic or agenda points.
  const extras = Object.values(objectives).filter(
    (obj) =>
      obj.type === "OTHER" &&
      !COVERED.includes(obj.id) &&
      (obj.scorers ?? []).length > 0,
  );

  return (
    <section className={ledger.Section}>
      <SectionLabel color="var(--neon-violet)">
        <FormattedMessage
          id="neonOtherPoints"
          description="Heading of the section for victory points that are not objectives (Support for the Throne, Custodians, Imperial…)."
          defaultMessage="Other points"
        />
      </SectionLabel>
      {support ? (
        <KeyRow label={<SupportTitle />} onClick={() => setOpen("support")}>
          <span className={ledger.Line}>
            {givenTo ? (
              <FormattedMessage
                id="neonSupportWentTo"
                description="The viewer's Support for the Throne is held by another player."
                defaultMessage="Yours went to {player}"
                values={{ player: <Who factionId={givenTo} /> }}
              />
            ) : (
              <span className={ledger.Quiet}>
                <FormattedMessage
                  id="neonSupportNotGiven"
                  description="The viewer still has their own Support for the Throne."
                  defaultMessage="Yours: not given"
                />
              </span>
            )}
          </span>
          {heldFrom.map((id) => (
            <span key={id} className={ledger.Line}>
              <FormattedMessage
                id="neonSupportHold"
                description="The viewer holds another player's Support for the Throne."
                defaultMessage="You hold {player}'s"
                values={{ player: <Who factionId={id} /> }}
              />
            </span>
          ))}
        </KeyRow>
      ) : null}
      {custodians ? (
        <KeyRow
          label={
            <FormattedMessage
              id="neonVpCustodians"
              description="Short label for the victory point from the Custodians token in a player's points breakdown."
              defaultMessage="Custodians"
            />
          }
          onClick={() => setOpen("custodians")}
        >
          {custodian ? <Who factionId={custodian} /> : <None />}
        </KeyRow>
      ) : null}
      {imperial ? (
        <KeyRow
          label={
            <FormattedMessage
              id="neonVpImperial"
              description="Short label for victory points from the Imperial strategy card in a player's points breakdown."
              defaultMessage="Imperial"
            />
          }
          onClick={() => setOpen("imperial")}
        >
          {imperialCounts.length === 0 ? (
            <None />
          ) : (
            imperialCounts.map(([id, n], index) => (
              <Fragment key={id}>
                {index > 0 ? <span className={ledger.Sep}> · </span> : null}
                <Who factionId={id} /> {n}
              </Fragment>
            ))
          )}
        </KeyRow>
      ) : null}
      {extras.map((obj) => (
        <KeyRow key={obj.id} label={obj.name}>
          {(obj.scorers ?? []).map((id, index) => (
            <Fragment key={`${id}-${index}`}>
              {index > 0 ? <span className={ledger.Sep}> · </span> : null}
              <Who factionId={id} />
            </Fragment>
          ))}
        </KeyRow>
      ))}
      {open === "support" ? (
        <SupportPage
          factionId={factionId}
          others={others}
          onClose={() => setOpen(undefined)}
        />
      ) : null}
      {open === "custodians" ? (
        <CustodiansPage order={order} onClose={() => setOpen(undefined)} />
      ) : null}
      {open === "imperial" ? (
        <ImperialPage
          factionId={factionId}
          order={order}
          onClose={() => setOpen(undefined)}
        />
      ) : null}
    </section>
  );
}
