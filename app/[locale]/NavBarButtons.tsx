import InstallNavButton from "../../src/components/InstallPrompt/InstallNavButton";
import { MapButton } from "../../src/components/QRCode/QRCodeButton";
import QRCodeButtonWrapper, {
  UndoButtonWrapper,
} from "../../src/components/QRCode/QRCodeButtonWrapper";
import SettingsButton from "../../src/components/SettingsModal/SettingsButton";
import FactionSwitcher from "./game/[gameId]/(faction)/FactionSwitcher";
import ThemeToggleWrapper from "./ThemeToggleWrapper";

export default function NavBarButtons() {
  return (
    <div className="flexRow" style={{ gap: "0.25rem" }}>
      <FactionSwitcher />
      <UndoButtonWrapper />
      <MapButton />
      <QRCodeButtonWrapper />
      <InstallNavButton />
      <ThemeToggleWrapper />
      <SettingsButton />
    </div>
  );
}
