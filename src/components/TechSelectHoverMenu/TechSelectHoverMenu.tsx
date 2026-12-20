"use client";

import PhoneTechPicker from "../TechResearchSection/PhoneTechPicker";

interface TechSelectHoverMenuProps {
  factionId: FactionId;
  ignorePrereqs?: boolean;
  label: string;
  techs: Tech[];
  selectTech: (tech: Tech) => void;
}

// A list of techs opens the picker sheet on every screen: grouped and coloured
// by type, with search.
export default function TechSelectHoverMenu(props: TechSelectHoverMenuProps) {
  return <PhoneTechPicker {...props} />;
}
