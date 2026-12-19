"use client";
import { getSiteUrl } from "../../util/siteUrl";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { useGameId } from "../../context/dataHooks";
import QRCodeButton, { QRCodeIconButton } from "./QRCodeButton";
import { usePathname } from "next/navigation";
import { isFactionPath } from "../../util/factionPath";
import UndoButton from "../UndoButton/UndoButton";

const BASE_URL = getSiteUrl("https://dev.ti-assistant.com");

function getQRCode(gameId: string, size: number): Promise<string> {
  return new Promise<string>((resolve) => {
    QRCode.toDataURL(
      `${BASE_URL}/game/${gameId}?source=qr`,
      {
        color: {
          dark: "#cecece",
          light: "#030303",
        },
        width: size,
        margin: 2,
      },
      (err, url) => {
        if (err) {
          throw err;
        }
        resolve(url);
      },
    );
  });
}

export default function QRCodeButtonWrapper({
  variant = "chip",
}: {
  variant?: "chip" | "icon";
}) {
  const pathname = usePathname();
  const gameId = useGameId();
  const [qrCode, setCode] = useState<string>("");

  useEffect(() => {
    const makeQRCode = async (gameId: string) => {
      const qrCodePromise = getQRCode(gameId, 280);

      setCode(await qrCodePromise);
    };

    makeQRCode(gameId);
  }, [gameId]);

  if (!gameId || gameId === "") {
    return null;
  }
  if (!pathname.includes("/game/") && !pathname.includes("/archive/")) {
    return null;
  }

  if (variant === "icon") {
    return <QRCodeIconButton gameId={gameId} qrCode={qrCode} />;
  }
  return <QRCodeButton gameId={gameId} qrCode={qrCode} />;
}

// Nav bar QR button: a plain icon on faction pages (where the game code text is
// hidden); nothing elsewhere, where the chip on the left is used instead.
export function FactionQRButton() {
  const pathname = usePathname();
  if (!isFactionPath(pathname)) {
    return null;
  }
  return <QRCodeButtonWrapper variant="icon" />;
}

export function UndoButtonWrapper({ keepSlot = false }: { keepSlot?: boolean }) {
  const pathname = usePathname();
  const gameId = useGameId();

  if (!gameId || gameId === "") {
    return null;
  }
  if (!pathname.includes("/game/") && !pathname.includes("/archive/")) {
    return null;
  }

  return <UndoButton gameId={gameId} keepSlot={keepSlot} />;
}
