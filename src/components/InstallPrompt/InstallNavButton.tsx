"use client";

import { usePathname } from "next/navigation";
import { useIntl } from "react-intl";
import {
  isPhoneGamePath,
  setInstallSheetOpen,
  useInstallKind,
  usePhoneWidth,
} from "../../util/install";
import { InstallAppIcon } from "./icons";

// Nav bar entry that reopens the install instructions. Only on phone game
// pages, and only when installing is possible (not standalone, not desktop).
export default function InstallNavButton() {
  const intl = useIntl();
  const pathname = usePathname();
  const kind = useInstallKind();
  const phone = usePhoneWidth();
  if (!kind || !phone || !isPhoneGamePath(pathname)) {
    return null;
  }
  return (
    <button
      className="iconButton"
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        borderRadius: "100%",
        width: "2rem",
        height: "2rem",
      }}
      aria-label={intl.formatMessage({
        id: "7DHgvH",
        defaultMessage: "Install app",
        description:
          "Button in the top bar that shows how to install the app on the phone.",
      })}
      onClick={() => setInstallSheetOpen(true)}
    >
      <div className="flexRow" style={{ width: "1.5rem", height: "1.5rem" }}>
        <InstallAppIcon width="100%" height="100%" />
      </div>
    </button>
  );
}
