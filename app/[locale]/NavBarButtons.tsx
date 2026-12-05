import { MapButton } from "../../src/components/QRCode/QRCodeButton";
import QRCodeButtonWrapper, {
  UndoButtonWrapper,
} from "../../src/components/QRCode/QRCodeButtonWrapper";
import GameViewsLink from "../../src/components/GameViewsLink/GameViewsLink";
import SettingsButton from "../../src/components/SettingsModal/SettingsButton";
import ThemeToggleWrapper from "./ThemeToggleWrapper";

export default function NavBarButtons() {
  return (
    <div className="flexRow" style={{ gap: "0.25rem" }}>
      <GameViewsLink />
      <UndoButtonWrapper />
      <MapButton />
      <QRCodeButtonWrapper />
      <ThemeToggleWrapper />
      <SettingsButton />
    </div>
  );
}
