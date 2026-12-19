"use client";

import { useCallback, useEffect } from "react";
import { useIntl } from "react-intl";
import { useActionLog } from "../../context/dataHooks";
import UndoSVG from "../../icons/ui/Undo";
import { useRedo, useUndo } from "../../util/api/undo";
import { clearRedo, syncRedoWithLog, useRedoCount } from "../../util/redo";
import RedoSVG from "../../icons/ui/Redo";
import { rem } from "../../util/util";
import { usePathname } from "next/navigation";

// keepSlot: with nothing to undo, show Undo disabled instead of removing it,
// so a fixed row of keys (the TV Sys window) keeps its layout.
export default function UndoButton({
  gameId,
  keepSlot = false,
}: {
  gameId: string;
  keepSlot?: boolean;
}) {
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
      disabled={!hasLog}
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
      }}
      aria-label={intl.formatMessage({
        id: "MT9r3I",
        description: "Label on a button that undoes the last action.",
        defaultMessage: "Undo",
      })}
      onClick={() => undo(gameId)}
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
      {hasLog || keepSlot ? undoButton : null}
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
