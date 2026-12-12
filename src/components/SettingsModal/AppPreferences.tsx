"use client";

import Cookies from "js-cookie";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { ModalContext, SettingsContext } from "../../context/contexts";
import { FormattedMessage, useIntl } from "react-intl";
import { InstallAppIcon } from "../InstallPrompt/icons";
import { setInstallSheetOpen, useInstallKind } from "../../util/install";
import { rem } from "../../util/util";
import Chip from "../Chip/Chip";
import ChipGroup from "../Chip/ChipGroup";
import styles from "./AppPreferences.module.scss";

const LOCALES: { locale: string; name: string }[] = [
  { locale: "en", name: "English" },
  { locale: "de", name: "Deutsch" },
  { locale: "fr", name: "Français" },
  { locale: "ru", name: "Русский" },
  { locale: "pl", name: "Polski" },
  { locale: "pt-BR", name: "Português" },
];

function Row({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: rem(4),
        padding: rem(8),
        border: "1px solid var(--neon-line)",
      }}
    >
      <div
        style={{
          fontFamily: "var(--tab-font)",
          fontWeight: 500,
          fontSize: rem(10),
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: "var(--muted-text)",
        }}
      >
        {label}
      </div>
      {children}
    </div>
  );
}

function LanguageRow() {
  const intl = useIntl();
  const { popModal } = use(ModalContext);
  const pathname = usePathname();
  const router = useRouter();
  return (
    <Row
      label={
        <FormattedMessage
          id="k7Yqtw"
          description="Label for the language setting."
          defaultMessage="Language"
        />
      }
    >
      <label className={styles.Select}>
        <span className={styles.Flag}>
          <Image
            src={`/images/flags/${intl.locale}.png`}
            alt=""
            fill
            sizes={rem(40)}
            style={{ objectFit: "contain" }}
          />
        </span>
        <select
          value={intl.locale}
          onChange={(e) => {
            const locale = e.target.value;
            Cookies.set("TI_LOCALE", locale);
            const parts = pathname.split("/");
            parts[1] = locale;
            popModal();
            router.push(parts.join("/"));
          }}
        >
          {LOCALES.map(({ locale, name }) => (
            <option key={locale} value={locale}>
              {name}
            </option>
          ))}
        </select>
        <svg className={styles.Chevron} viewBox="0 0 14 14" aria-hidden>
          <path
            d="M2 5l5 5 5-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </label>
    </Row>
  );
}

function InstallRow() {
  const intl = useIntl();
  const { popModal } = use(ModalContext);
  const kind = useInstallKind();
  if (!kind) {
    return null;
  }
  return (
    <button
      className="primary"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: rem(8),
        height: rem(40),
      }}
      onClick={() => {
        popModal();
        setInstallSheetOpen(true);
      }}
    >
      <div className="flexRow" style={{ width: rem(20), height: rem(20) }}>
        <InstallAppIcon width="100%" height="100%" />
      </div>
      {intl.formatMessage({
        id: "7DHgvH",
        defaultMessage: "Install app",
        description:
          "Button in the top bar that shows how to install the app on the phone.",
      })}
    </button>
  );
}

function MapTilesRow() {
  const { settings, updateSetting } = use(SettingsContext);
  const mapTiles = settings["map-tiles"] ?? "VECTOR";
  return (
    <Row label="Map tiles">
      <ChipGroup>
        <Chip
          selected={mapTiles === "VECTOR"}
          toggleFn={() => updateSetting("map-tiles", "VECTOR")}
        >
          Vector
        </Chip>
        <Chip
          selected={mapTiles === "ARTWORK"}
          toggleFn={() => updateSetting("map-tiles", "ARTWORK")}
        >
          Artwork
        </Chip>
      </ChipGroup>
    </Row>
  );
}

// First section of the settings modal: things that belong to the device and
// not to a game.
export default function AppPreferences() {
  return (
    <div
      className="flexColumn"
      style={{ alignItems: "stretch", width: "min(100%, 32rem)", gap: rem(8) }}
    >
      <InstallRow />
      <LanguageRow />
      <MapTilesRow />
    </div>
  );
}
