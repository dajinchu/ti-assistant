"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PropsWithChildren } from "react";
import { useGameId } from "../../context/dataHooks";
import { rem } from "../../util/util";

// Main, objectives and faction pages have no other way back to the page that
// lists them, so on those pages the nav bar's home link is replaced with a
// back arrow to it (the game id beside it is a separate QR chip). Everywhere else, `children` (the home link) is shown.
export default function GameViewsLink({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const gameId = useGameId();

  if (!gameId || !/\/game\/[^/]+\/[^/]+/.test(pathname)) {
    return children;
  }

  return (
    <Link
      href={`/game/${gameId}`}
      title="Switch view"
      aria-label="Switch view"
      style={{
        display: "flex",
        alignItems: "center",
        paddingInline: rem(6),
        height: rem(32),
        fontSize: rem(18),
        fontFamily: "var(--main-font)",
        color: "var(--foreground-color)",
        textDecoration: "none",
      }}
    >
      <span style={{ fontSize: rem(24), lineHeight: 1 }}>‹</span>
    </Link>
  );
}
