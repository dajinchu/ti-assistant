import { getFirestore } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import {
  canEditGame,
  getTimersInTransaction,
} from "../../../../server/util/fetch";
import { getFirestoreAdmin } from "../../../../src/util/server";
import { getServerTimerUpdates } from "../../../../src/util/timerSync";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ gameId: string }> },
) {
  const { gameId } = await params;

  const canEdit = await canEditGame(gameId);
  if (!canEdit) {
    return new Response("Not authorized", {
      status: 403,
    });
  }

  const data = (await req.json()) as TimerUpdateData;

  const db = await getFirestoreAdmin();

  const timersRef = db.collection("timers").doc(gameId);

  try {
    await db.runTransaction(async (t) => {
      const timers = await getTimersInTransaction(timersRef, t);

      if (!data.timestamp) {
        return new Response("Missing info", {
          status: 422,
        });
      }

      // Only move timers forward. Different devices count different timers
      // (e.g. the active faction's), so merge per timer instead of letting
      // whichever device has the highest game time overwrite the rest.
      // Paused is set elsewhere and is ignored here.
      const updates = getServerTimerUpdates(timers, data.timers);
      if (Object.keys(updates).length === 0) {
        return;
      }

      // Moving the game clock moves the anchor every device counts from.
      t.update(
        timersRef,
        updates.game !== undefined
          ? { ...updates, gameSavedAt: Date.now() }
          : updates,
      );
    });
  } catch (e) {
    console.log("Transaction failed", e);
  }

  return NextResponse.json({ success: true });
}
