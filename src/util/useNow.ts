import { useEffect, useState } from "react";
import { Optional } from "./types/types";

// The current time, updated every second while `running`. Undefined until
// mounted, so server and client renders match.
export function useNow(running = true): Optional<number> {
  const [now, setNow] = useState<Optional<number>>();

  useEffect(() => {
    setNow(Date.now());
    if (!running) {
      return;
    }
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [running]);

  return now;
}
