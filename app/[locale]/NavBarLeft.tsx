"use client";

import { usePathname } from "next/navigation";
import { PropsWithChildren } from "react";
import { isFactionPath } from "../../src/util/factionPath";
import FactionSwitcher from "./game/[gameId]/(faction)/FactionSwitcher";

// On a faction page the left of the nav bar is the Play As switcher; elsewhere
// `children` (home link / back link and game code chip) are shown.
export default function NavBarLeft({ children }: PropsWithChildren) {
  const pathname = usePathname();
  if (isFactionPath(pathname)) {
    return <FactionSwitcher />;
  }
  return children;
}
