export function factionTechChoiceComplete(faction: Faction): boolean {
  if (!faction.startswith?.choice) {
    return true;
  }
  const numSelected = (faction.startswith.techs ?? []).length;
  let numRequired = faction.startswith.choice.select;
  let numAvailable = faction.startswith.choice.options.length;
  if (faction.id === "Deepwrought Scholarate") {
    numRequired = 2;
    numAvailable = 2;
  }
  return numSelected === numRequired || numSelected === numAvailable;
}

export function factionSubFactionChoiceComplete(faction: Faction): boolean {
  if (faction.id !== "Council Keleres") {
    return true;
  }
  return (faction.startswith?.planets ?? []).length !== 0;
}

// Whether this faction still has a starting choice to make.
export function factionHasPendingChoices(
  faction: Faction,
  options: Options,
): boolean {
  const hideTechs = !!options.hide?.includes("TECHS");
  return (
    !factionSubFactionChoiceComplete(faction) ||
    (!hideTechs && !factionTechChoiceComplete(faction))
  );
}

export function setupPhaseComplete(
  factions: Partial<Record<FactionId, Faction>>,
  revealedObjectives: string[],
  options: Options,
): boolean {
  const hideObjectives = options.hide?.includes("OBJECTIVES");
  return (
    Object.values(factions).every(
      (faction) => !factionHasPendingChoices(faction, options),
    ) &&
    (revealedObjectives.length === 2 || !!hideObjectives)
  );
}
