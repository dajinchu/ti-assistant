"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useGameId } from "../../context/dataHooks";
import { rem } from "../../util/util";

// Main, objectives and faction pages have no other way back to the page that
// lists them, so show a link to it in the nav bar.
export default function GameViewsLink() {
  const pathname = usePathname();
  const gameId = useGameId();

  if (!gameId || !/\/game\/[^/]+\/[^/]+/.test(pathname)) {
    return null;
  }

  return (
    <Link
      href={`/game/${gameId}`}
      className="iconButton"
      title="Switch view"
      style={{
        display: "flex",
        alignItems: "center",
        gap: rem(2),
        height: rem(32),
        padding: `0 ${rem(8)}`,
        borderRadius: rem(16),
        fontSize: rem(14),
        fontFamily: "var(--main-font)",
        color: "var(--foreground-color)",
        textDecoration: "none",
      }}
    >
      <span style={{ fontSize: rem(18), lineHeight: 1 }}>‹</span>
      {gameId}
    </Link>
  );
}
