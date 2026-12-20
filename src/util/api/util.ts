import Cookies from "js-cookie";

export function setGameId(gameId: string) {
  if (!Cookies.get("gameid") || Cookies.get("gameid") !== gameId) {
    Cookies.set("gameid", gameId);
  }
}

export function getGameId() {
  return Cookies.get("gameid");
}

export function arrayUnion<Type>(array: Type[], value: Type) {
  const set = new Set(array);
  set.add(value);
  return Array.from(set);
}

export function arrayRemove<Type>(array: Type[], value: Type) {
  const set = new Set(array);
  set.delete(value);
  return Array.from(set);
}

export function updateArray<Type>(array: Type[], add: Type[], remove: Type[]) {
  const set = new Set(array);
  for (const value of add) {
    set.add(value);
  }
  for (const value of remove) {
    set.delete(value);
  }
  return Array.from(set);
}

export async function getter(url: string) {
  const res = await fetch(url, {
    method: "GET",
    credentials: "include",
  });
  return await res.json();
}

// The server answers 503 when its transaction kept losing to other devices
// writing at the same moment. The change was not saved, so it is safe to send
// again; any other failure is final.
const RETRY_DELAYS = [250, 600, 1200];

export async function poster(
  url: string,
  data: any,
  timestamp: number,
  gameTime: number,
): Promise<any> {
  data.gameTime = gameTime;
  data.timestamp = timestamp;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(data),
    });

    if (res.status === 503 && attempt < RETRY_DELAYS.length) {
      const delay = (RETRY_DELAYS[attempt] ?? 500) * (0.75 + Math.random() / 2);
      await new Promise((r) => setTimeout(r, delay));
      continue;
    }

    const val = await res.json().catch(() => ({}));

    if (res.status !== 200) {
      throw new PostError(res.status, val.message);
    }
    return val;
  }
}

export class PostError extends Error {
  constructor(
    public status: number,
    message?: string,
  ) {
    super(message ?? `Request failed (${status})`);
  }
}

export function hasScoredObjective(factionId: FactionId, objective: Objective) {
  return (objective.scorers ?? []).includes(factionId);
}
