import { MapButton } from "../../src/components/QRCode/QRCodeButton";
import {
  FactionQRButton,
  UndoButtonWrapper,
} from "../../src/components/QRCode/QRCodeButtonWrapper";
import SettingsButton from "../../src/components/SettingsModal/SettingsButton";

export default function NavBarButtons() {
  return (
    <div className="flexRow" style={{ gap: "0.25rem" }}>
      <FactionQRButton />
      <UndoButtonWrapper />
      <MapButton />
      <SettingsButton />
    </div>
  );
}
