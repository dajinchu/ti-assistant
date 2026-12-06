import { Events } from "../../../../../../../src/util/api/events";

type DataUpdate = (data: GameUpdateData) => void;

export const SUPPORT = "Support for the Throne";

// Who the giver's Support for the Throne went to, if anyone. The TV records it
// as a keyed score: the receiver scores, keyed by the giver.
export function supportReceiver(
  support: Objective | undefined,
  giver: FactionId,
): FactionId | undefined {
  return support?.keyedScorers?.[giver]?.[0];
}

// Who holds this faction's Alliance, if anyone.
export function allianceHolder(
  alliances: Partial<Record<FactionId, FactionId[]>>,
  giver: FactionId,
): FactionId | undefined {
  for (const [holder, list] of Object.entries(alliances)) {
    if (holder === "Mahact Gene-Sorcerers") {
      continue;
    }
    if ((list ?? []).includes(giver)) {
      return holder as FactionId;
    }
  }
  return undefined;
}

// Same events the Other panel sends. A giver has one Support to give, so a new
// receiver replaces the old one.
export function setSupportGiven(
  dataUpdate: DataUpdate,
  support: Objective | undefined,
  giver: FactionId,
  receiver: FactionId | undefined,
) {
  const prev = supportReceiver(support, giver);
  if (prev === receiver) {
    return;
  }
  if (receiver) {
    dataUpdate(Events.ScoreObjectiveEvent(receiver, SUPPORT, giver));
  }
  if (prev) {
    dataUpdate(Events.UnscoreObjectiveEvent(prev, SUPPORT, giver));
  }
}

// Gaining an Alliance takes it from whoever held it; losing needs the holder.
export function setAllianceGiven(
  dataUpdate: DataUpdate,
  alliances: Partial<Record<FactionId, FactionId[]>>,
  giver: FactionId,
  receiver: FactionId | undefined,
) {
  const prev = allianceHolder(alliances, giver);
  if (receiver) {
    dataUpdate(Events.GainAllianceEvent(receiver, giver));
  } else if (prev) {
    dataUpdate(Events.LoseAllianceEvent(prev, giver));
  }
}
