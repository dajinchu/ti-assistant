// The tab the faction page last showed. It outlives navigation between
// factions, so a user's choice sticks.
let rememberedTab: string | undefined;

export function getRememberedTab() {
  return rememberedTab;
}

export function setRememberedTab(tab: string) {
  rememberedTab = tab;
}
