"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { gamePath, parseGameInput } from "../../src/util/lastGame";
import styles from "./home-page.module.scss";

// Camera view that decodes a game QR code. The decoder (qr-scanner) is loaded
// only when this opens.
export default function QRScannerModal({ onClose }: { onClose: () => void }) {
  const intl = useIntl();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string>();

  const notGame = intl.formatMessage({
    id: "B+a6AR",
    defaultMessage: "Not a TI Assistant game",
    description: "Error shown when a scanned QR code is not a link to a game.",
  });
  const noCamera = intl.formatMessage({
    id: "QO5aTl",
    defaultMessage: "Camera unavailable",
    description:
      "Error shown when the camera cannot be opened to scan a QR code.",
  });
  const needsHttps = intl.formatMessage({
    id: "fSiTjr",
    defaultMessage: "Camera needs an https connection",
    description:
      "Error shown when the QR scanner is opened on an insecure (http) page, where browsers block the camera.",
  });
  const cameraDenied = intl.formatMessage({
    id: "M2QZpl",
    defaultMessage: "Camera access denied",
    description:
      "Error shown when the user or browser settings refused camera permission for the QR scanner.",
  });

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    let scanner: { stop: () => void; destroy: () => void } | undefined;
    let done = false;

    async function start() {
      const video = videoRef.current;
      if (!video) {
        return;
      }
      // Browsers only expose the camera on secure (https or localhost) pages.
      if (!window.isSecureContext || !navigator.mediaDevices) {
        setError(needsHttps);
        return;
      }
      try {
        const { default: QrScanner } = await import("qr-scanner");
        if (cancelled) {
          return;
        }
        // The in-game QR codes are light modules on a dark background. The
        // native BarcodeDetector cannot read inverted codes, so use the
        // bundled decoder everywhere and have it try inverted frames too.
        (
          QrScanner as unknown as { _disableBarcodeDetector: boolean }
        )._disableBarcodeDetector = true;
        const instance = new QrScanner(
          video,
          (result) => {
            if (done) {
              return;
            }
            const parsed = parseGameInput(result.data);
            if (!parsed) {
              setError(notGame);
              return;
            }
            done = true;
            instance.stop();
            router.push(gamePath(parsed.gameId, parsed.factionId));
          },
          {
            preferredCamera: "environment",
            returnDetailedScanResult: true,
            highlightScanRegion: true,
            maxScansPerSecond: 8,
          },
        );
        instance.setInversionMode("both");
        scanner = instance;
        await instance.start();
      } catch (err) {
        console.error("QR scanner failed to start", err);
        if (!cancelled) {
          const name = err instanceof Error ? err.name : "";
          setError(
            name === "NotAllowedError" || name === "SecurityError"
              ? cameraDenied
              : noCamera,
          );
        }
      }
    }
    start();

    return () => {
      cancelled = true;
      scanner?.stop();
      scanner?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const title = intl.formatMessage({
    id: "gEQ0re",
    defaultMessage: "Scan QR Code",
    description:
      "Button on the home page that opens the camera to scan a game's QR code.",
  });

  return (
    <div
      className={styles.ScannerOverlay}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <video ref={videoRef} className={styles.ScannerVideo} playsInline muted />
      <div className={styles.ScannerBar}>
        <span>{title}</span>
        <button className="outline" onClick={onClose}>
          {intl.formatMessage({
            id: "iM4CUm",
            defaultMessage: "Close",
            description: "Button that closes the QR code scanner.",
          })}
        </button>
      </div>
      {error ? <div className={styles.ScannerError}>{error}</div> : null}
    </div>
  );
}
