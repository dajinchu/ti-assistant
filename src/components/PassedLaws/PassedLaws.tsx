"use client";

import { FormattedMessage } from "react-intl";
import { AgendaRow } from "../../AgendaRow";
import { useAgendas, useViewOnly } from "../../context/dataHooks";
import { useDataUpdate } from "../../util/api/dataUpdate";
import { Events } from "../../util/api/events";
import styles from "./PassedLaws.module.scss";

// Laws currently in effect, listed under the speaker order.
export default function PassedLaws() {
  const agendas = useAgendas();
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();

  const passedLaws = Object.values(agendas).filter((agenda) => {
    return agenda.passed && agenda.type === "LAW";
  });

  if (passedLaws.length === 0) {
    return null;
  }

  function removeAgenda(agendaId: AgendaId) {
    const target = agendas[agendaId]?.target;
    if (!target) {
      return;
    }
    dataUpdate(Events.RepealAgendaEvent(agendaId, target));
  }

  return (
    <div className={styles.PassedLaws}>
      <h3 className={styles.Heading}>
        <FormattedMessage
          id="9qHL4G"
          description="Text on a hover menu that will display the current laws that have been passed."
          defaultMessage="{count} {count, plural, one {Law} other {Laws}} in Effect"
          values={{ count: passedLaws.length }}
        />
      </h3>
      {passedLaws.map((agenda) => (
        <div key={agenda.id} className={styles.Law}>
          <AgendaRow
            agenda={agenda}
            removeAgenda={viewOnly ? undefined : removeAgenda}
          />
        </div>
      ))}
    </div>
  );
}
