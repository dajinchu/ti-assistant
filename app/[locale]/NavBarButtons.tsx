import { MapButton } from "../../src/components/QRCode/QRCodeButton";
import { UndoButtonWrapper } from "../../src/components/QRCode/QRCodeButtonWrapper";
import SettingsButton from "../../src/components/SettingsModal/SettingsButton";
import FactionSwitcher from "./game/[gameId]/(faction)/FactionSwitcher";

export default function NavBarButtons() {
  return (
    <div className="flexRow" style={{ gap: "0.25rem" }}>
      <FactionSwitcher />
      <UndoButtonWrapper />
      <MapButton />
      <SettingsButton />
    </div>
  );
}
