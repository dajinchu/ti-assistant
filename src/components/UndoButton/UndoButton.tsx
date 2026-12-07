"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useActionLog } from "../../context/dataHooks";
import UndoSVG from "../../icons/ui/Undo";
import { useRedo, useUndo } from "../../util/api/undo";
import { clearRedo, syncRedoWithLog, useRedoCount } from "../../util/redo";
import RedoSVG from "../../icons/ui/Redo";
import { rem } from "../../util/util";
import { usePathname } from "next/navigation";

export default function UndoButton({ gameId }: { gameId: string }) {
  const actionLog = useActionLog();
  const pathname = usePathname();
  const undo = useUndo();
  const redo = useRedo();
  const redoCount = useRedoCount(gameId);
  const intl = useIntl();
  const newest = actionLog?.[0];
  const newestTimestamp = newest?.timestampMillis;
  const newestAction = newest?.data.action;
  const logLength = actionLog?.length ?? 0;
  // Two taps: the first arms the button, the second undoes. It disarms itself
  // after a few seconds.
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Drop the redo stack when the game changes or someone else acts.
  useEffect(() => {
    syncRedoWithLog(
      gameId,
      newestTimestamp !== undefined && newestAction
        ? {
            timestamp: newestTimestamp,
            action: newestAction,
            length: logLength,
          }
        : undefined,
    );
  }, [gameId, newestTimestamp, newestAction, logLength]);
  useEffect(() => () => clearRedo(), [gameId]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!gameId || !pathname.includes("/game/")) {
        return;
      }
      if (!event.ctrlKey) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "y" || (key === "z" && event.shiftKey)) {
        if (redoCount > 0) {
          event.preventDefault();
          redo(gameId);
        }
        return;
      }
      if (key === "z" && actionLog && actionLog.length > 0) {
        undo(gameId);
      }
    },
    [gameId, actionLog, redoCount, pathname],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown]);

  if (!pathname.includes("/game/")) {
    return null;
  }

  const hasLog = !!actionLog && actionLog.length > 0;

  const undoButton = (
    <button
      className="iconButton"
      onKeyDown={(event) => {
        if (event.ctrlKey && event.key === "z") {
          undo(gameId);
        }
      }}
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        borderRadius: "100%",
        width: rem(32),
        height: rem(32),
        fontSize: "1rem",
        ...(armed
          ? {
              backgroundColor: "var(--ivory)",
              "--foreground-color": "var(--primary-fg)",
              boxShadow: "0 0 0 2px var(--ivory)",
            }
          : {}),
      }}
      aria-pressed={armed}
      aria-label={
        armed
          ? intl.formatMessage({
              id: "tKww3Z",
              description:
                "Label on the undo button after the first tap; tapping again undoes the last action.",
              defaultMessage: "Tap again to undo",
            })
          : intl.formatMessage({
              id: "MT9r3I",
              description: "Label on a button that undoes the last action.",
              defaultMessage: "Undo",
            })
      }
      onClick={() => {
        clearTimeout(timer.current);
        if (armed) {
          setArmed(false);
          undo(gameId);
          return;
        }
        setArmed(true);
        timer.current = setTimeout(() => setArmed(false), 3000);
      }}
    >
      <div className="flexRow" style={{ width: rem(24), height: rem(24) }}>
        <UndoSVG />
      </div>
      {/* <FormattedMessage
        id="49oatW"
        description="Text shown on a button that will undo the previous action."
        defaultMessage="Undo"
      /> */}
    </button>
  );

  return (
    <>
      {hasLog ? undoButton : null}
      {redoCount > 0 ? (
        <button
          className="iconButton"
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            borderRadius: "100%",
            width: rem(32),
            height: rem(32),
            fontSize: "1rem",
          }}
          aria-label={intl.formatMessage({
            id: "YWivzc",
            description:
              "Label on a button that redoes the last undone action.",
            defaultMessage: "Redo",
          })}
          onClick={() => redo(gameId)}
        >
          <div className="flexRow" style={{ width: rem(24), height: rem(24) }}>
            <RedoSVG />
          </div>
        </button>
      ) : null}
    </>
  );
}
