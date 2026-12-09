import { MapButton } from "../../src/components/QRCode/QRCodeButton";
import {
  FactionQRButton,
  UndoButtonWrapper,
} from "../../src/components/QRCode/QRCodeButtonWrapper";
import SettingsButton from "../../src/components/SettingsModal/SettingsButton";
import styles from "./root.module.scss";
import ThemeToggleWrapper from "./ThemeToggleWrapper";

export default function NavBarButtons() {
  return (
    <div className="flexRow" style={{ gap: "0.25rem" }}>
      <UndoButtonWrapper />
      <MapButton />
      <FactionQRButton />
      <div className={styles.DesktopOnly}>
        <ThemeToggleWrapper />
      </div>
      <SettingsButton />
    </div>
  );
}
