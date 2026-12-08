interface TimerUpdateData {
  timers: Timers;
  timestamp?: number;
}

interface Timers {
  firstAgenda?: number;
  game?: number;
  secondAgenda?: number;
  paused?: boolean;
  // Server time (ms) when `game` was last written while running. Every device
  // shows game + seconds since then, so they all agree.
  gameSavedAt?: number;
  [key: string]: Optional<number>;
}
