"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { useIntl } from "react-intl";
import ScanQRSVG from "../../src/icons/ui/ScanQR";
import { gamePath, parseGameInput } from "../../src/util/lastGame";
import { gameIdString } from "../../src/util/strings";
import styles from "./home-page.module.scss";

const QRScannerModal = dynamic(() => import("./QRScannerModal"), {
  ssr: false,
});

export default function JoinGame() {
  const intl = useIntl();
  const placeholder = gameIdString(intl);
  const [gameId, setGameId] = useState("");
  const [scanning, setScanning] = useState(false);

  function maybeClearGameId() {
    if (gameId === placeholder) {
      setGameId("");
    }
  }

  // Accepts a bare game code or a pasted game link.
  const parsed = gameId === placeholder ? undefined : parseGameInput(gameId);

  const joinLabel = intl.formatMessage({
    id: "QFhw/l",
    defaultMessage: "Join Game",
    description: "A button that will join the game with a specified ID.",
  });

  const scanLabel = intl.formatMessage({
    id: "gEQ0re",
    defaultMessage: "Scan QR Code",
    description:
      "Button on the home page that opens the camera to scan a game's QR code.",
  });

  return (
    <div className={styles.JoinRow}>
      <input
        type="textbox"
        value={gameId}
        placeholder={placeholder}
        onFocus={maybeClearGameId}
        onInput={(e) => setGameId(e.currentTarget.value)}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
      />
      {parsed ? (
        <Link
          className="outline"
          href={gamePath(parsed.gameId, parsed.factionId)}
        >
          {joinLabel}
        </Link>
      ) : (
        <button className="outline" disabled>
          {joinLabel}
        </button>
      )}
      <button
        className={`outline ${styles.ScanButton}`}
        aria-label={scanLabel}
        title={scanLabel}
        onClick={() => setScanning(true)}
      >
        <ScanQRSVG />
      </button>
      {scanning ? <QRScannerModal onClose={() => setScanning(false)} /> : null}
    </div>
  );
}
