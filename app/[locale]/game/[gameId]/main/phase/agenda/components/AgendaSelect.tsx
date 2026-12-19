import { FormattedMessage } from "react-intl";
import { AgendaRow } from "../../../../../../../../src/AgendaRow";
import { PickerSheet } from "../../../../../../../../src/components/PickerSheet/PickerSheet";
import {
  useAgendas,
  useCurrentTurn,
  useViewOnly,
} from "../../../../../../../../src/context/dataHooks";
import { getActiveAgenda } from "../../../../../../../../src/util/actionLog";
import { useDataUpdate } from "../../../../../../../../src/util/api/dataUpdate";
import { Events } from "../../../../../../../../src/util/api/events";
import { Optional } from "../../../../../../../../src/util/types/types";

export default function AgendaSelect({
  triggerClassName,
}: {
  // Restyles the picker's trigger where it opens a sheet (TV, phone).
  triggerClassName?: string;
  // Accepted for old callers; the sheet sets its own type size.
  fontSize?: string;
}) {
  const agendas = useAgendas();
  const currentTurn = useCurrentTurn();
  const dataUpdate = useDataUpdate();
  const viewOnly = useViewOnly();

  let currentAgenda: Optional<Agenda>;
  const activeAgenda = getActiveAgenda(currentTurn);

  if (activeAgenda) {
    currentAgenda = agendas[activeAgenda];
  }

  const orderedAgendas = Object.values(agendas).sort((a, b) => {
    if (a.name < b.name) {
      return -1;
    }
    return 1;
  });

  if (currentAgenda) {
    return (
      <AgendaRow
        agenda={currentAgenda}
        removeAgenda={() =>
          dataUpdate(Events.HideAgendaEvent(currentAgenda.id))
        }
      />
    );
  }

  const label = (
    <FormattedMessage
      id="ZAYAbS"
      description="Instruction telling the speaker to reveal an agenda."
      defaultMessage="Reveal and Read one Agenda"
    />
  );

  // Where pickers open as sheets (the TV, phones), the agendas are a
  // searchable list that always fits the screen; elsewhere the hover menu.
  return (
    <PickerSheet
      label={label}
      triggerClassName={triggerClassName}
      disabled={viewOnly}
      items={orderedAgendas.map((agenda) => ({
        id: agenda.id,
        label: agenda.name,
        secondary: agenda.resolved ? (
          <FormattedMessage
            id="neonAgendaResolved"
            defaultMessage="Resolved"
            description="Marks an agenda in the reveal list that was already resolved this game."
          />
        ) : undefined,
      }))}
      onSelect={(agendaId) =>
        dataUpdate(Events.RevealAgendaEvent(agendaId as AgendaId))
      }
    />
  );
}
