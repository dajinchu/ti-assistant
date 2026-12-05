import { getActiveCombat, getCombats } from "../actionLog";
import { getCurrentTurnLogEntries } from "../api/actionLog";

function isSameCombat(a: CombatEvent, b: CombatEvent) {
  return (
    a.type === b.type && a.attacker === b.attacker && a.defender === b.defender
  );
}

export class StartCombatHandler implements Handler {
  constructor(
    public gameData: StoredGameData,
    public data: StartCombatData,
  ) {}

  validate(): boolean {
    const event = this.data.event;
    if (event.attacker === event.defender) {
      return false;
    }
    const currentTurn = getCurrentTurnLogEntries(this.gameData.actionLog ?? []);
    if (getActiveCombat(currentTurn)) {
      return false;
    }
    // Only one space combat can happen during a tactical action.
    if (
      event.type === "SPACE" &&
      getCombats(currentTurn).some((combat) => combat.type === "SPACE")
    ) {
      return false;
    }
    return true;
  }

  getUpdates(): Record<string, any> {
    return {
      [`state.paused`]: false,
      [`sequenceNum`]: "INCREMENT",
    };
  }

  getLogEntry(): ActionLogEntry<GameUpdateData> {
    return {
      timestampMillis: Date.now(),
      data: this.data,
    };
  }

  getActionLogAction(_: ActionLogEntry<GameUpdateData>): ActionLogAction {
    return "IGNORE";
  }
}

export class CancelCombatHandler implements Handler {
  constructor(
    public gameData: StoredGameData,
    public data: CancelCombatData,
  ) {}

  validate(): boolean {
    return true;
  }

  getUpdates(): Record<string, any> {
    return {
      [`state.paused`]: false,
      [`sequenceNum`]: "INCREMENT",
    };
  }

  getLogEntry(): ActionLogEntry<GameUpdateData> {
    return {
      timestampMillis: Date.now(),
      data: this.data,
    };
  }

  getActionLogAction(entry: ActionLogEntry<GameUpdateData>): ActionLogAction {
    if (
      entry.data.action === "START_COMBAT" &&
      isSameCombat(entry.data.event, this.data.event)
    ) {
      return "DELETE";
    }

    return "IGNORE";
  }
}

export class EndCombatHandler implements Handler {
  constructor(
    public gameData: StoredGameData,
    public data: EndCombatData,
  ) {}

  validate(): boolean {
    const currentTurn = getCurrentTurnLogEntries(this.gameData.actionLog ?? []);
    const activeCombat = getActiveCombat(currentTurn);
    return !!activeCombat && isSameCombat(activeCombat, this.data.event);
  }

  getUpdates(): Record<string, any> {
    return {
      [`state.paused`]: false,
      [`sequenceNum`]: "INCREMENT",
    };
  }

  getLogEntry(): ActionLogEntry<GameUpdateData> {
    return {
      timestampMillis: Date.now(),
      data: this.data,
    };
  }

  getActionLogAction(_: ActionLogEntry<GameUpdateData>): ActionLogAction {
    return "IGNORE";
  }
}

export class ResumeCombatHandler implements Handler {
  constructor(
    public gameData: StoredGameData,
    public data: ResumeCombatData,
  ) {}

  validate(): boolean {
    return true;
  }

  getUpdates(): Record<string, any> {
    return {
      [`state.paused`]: false,
      [`sequenceNum`]: "INCREMENT",
    };
  }

  getLogEntry(): ActionLogEntry<GameUpdateData> {
    return {
      timestampMillis: Date.now(),
      data: this.data,
    };
  }

  getActionLogAction(entry: ActionLogEntry<GameUpdateData>): ActionLogAction {
    if (
      entry.data.action === "END_COMBAT" &&
      isSameCombat(entry.data.event, this.data.event)
    ) {
      return "DELETE";
    }

    return "IGNORE";
  }
}
