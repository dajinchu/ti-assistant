import { Optional } from "./types/types";

// A hero is "unspent" while it is unlocked and not yet played: its state is
// readied. Heroes unlock themselves at three scored objectives and are purged
// when played, so this is derived; nothing about it is stored.
export function hasUnspentHero(
  faction: Optional<Faction>,
  leaders: Partial<Record<LeaderId, Leader>>,
): boolean {
  if (!faction) {
    return false;
  }
  return Object.values(leaders).some(
    (leader) =>
      leader.type === "HERO" &&
      leader.faction === faction.id &&
      // Keleres has one hero per sub faction; only theirs counts.
      (!leader.subFaction ||
        !faction.startswith?.faction ||
        leader.subFaction === faction.startswith.faction) &&
      leader.state === "readied",
  );
}
