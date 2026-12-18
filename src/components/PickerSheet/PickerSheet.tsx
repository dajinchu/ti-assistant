"use client";

import {
  createContext,
  PropsWithChildren,
  ReactNode,
  use,
  useEffect,
  useRef,
  useState,
} from "react";
// @ts-ignore -- @types/react-dom is not installed.
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { useEscapeToClose } from "../../util/useEscapeToClose";
import styles from "./PickerSheet.module.scss";

// Provided by the phone faction page. Pickers outside of it (the main screen)
// keep their hover menus.
const PhonePickerContext = createContext(false);

export function PhonePickerProvider({ children }: PropsWithChildren) {
  return <PhonePickerContext value={true}>{children}</PhonePickerContext>;
}

export function usePhonePicker() {
  return use(PhonePickerContext);
}

export interface PickerItem<T extends string = string> {
  id: T;
  // What the row shows.
  label: ReactNode;
  // Plain text used by the search field. Defaults to the label when a string.
  searchText?: string;
  icon?: ReactNode;
  secondary?: ReactNode;
}

const SEARCH_THRESHOLD = 10;

// Renders the bottom sheet picker on the phone, and the given fallback (the
// hover menu) everywhere else.
export default function PickerOrMenu<T extends string>({
  fallback,
  ...props
}: PickerSheetProps<T> & { fallback: ReactNode }) {
  const phone = usePhonePicker();
  if (!phone) {
    return fallback;
  }
  return <PickerSheet {...props} />;
}

interface PickerSheetProps<T extends string = string> {
  // Text of the trigger button, and the sheet title.
  label: ReactNode;
  items: PickerItem<T>[];
  onSelect: (id: T) => void;
  disabled?: boolean;
  // A shorter trigger, for pickers that sit inside a small frame.
  compact?: boolean;
  // What the trigger shows, when that should differ from the sheet's title
  // (for instance the current choice).
  triggerLabel?: ReactNode;
  // Extra class for the trigger, to restyle it for a tight layout.
  triggerClassName?: string;
}

export function PickerSheet<T extends string>({
  label,
  items,
  onSelect,
  disabled,
  compact,
  triggerLabel,
  triggerClassName,
}: PickerSheetProps<T>) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={`${styles.Trigger} ${compact ? styles.compact : ""} ${triggerClassName ?? ""}`}
        onClick={() => setOpen(true)}
        disabled={disabled}
        aria-haspopup="dialog"
        data-part="trigger"
      >
        <span>{triggerLabel ?? label}</span>
        <span
          className={styles.Chevron}
          aria-hidden="true"
          data-part="chevron"
        />
      </button>
      {open ? (
        <Sheet
          title={label}
          items={items}
          onClose={() => setOpen(false)}
          onSelect={(id) => {
            setOpen(false);
            onSelect(id);
          }}
        />
      ) : null}
    </>
  );
}

export function SheetFrame({
  title,
  onClose,
  tall,
  children,
}: PropsWithChildren<{
  title: ReactNode;
  onClose: () => void;
  // Fill most of the screen instead of fitting the content.
  tall?: boolean;
}>) {
  const intl = useIntl();
  const [mounted, setMounted] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEscapeToClose(true, onClose);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) {
      return;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // iOS Safari does not shrink the layout viewport for the keyboard, so fit
    // the overlay to the visual viewport instead.
    const viewport = window.visualViewport;
    const apply = () => {
      frame = 0;
      const overlay = overlayRef.current;
      if (!viewport || !overlay) {
        return;
      }
      overlay.style.setProperty("--vv-top", `${viewport.offsetTop}px`);
      overlay.style.setProperty("--vv-height", `${viewport.height}px`);
    };
    // The keyboard's slide fires many events per frame; apply once a frame.
    let frame = 0;
    const fit = () => {
      if (!frame) {
        frame = requestAnimationFrame(apply);
      }
    };
    apply();
    viewport?.addEventListener("resize", fit);
    viewport?.addEventListener("scroll", fit);
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
      document.body.style.overflow = previous;
    };
  }, [mounted]);

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div ref={overlayRef} className={styles.Overlay} onClick={onClose}>
      <div
        className={`${styles.Sheet} ${tall ? styles.tall : ""}`}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="nf" data-close aria-hidden>
          <i />
        </span>
        <div className={styles.Header}>
          <div className={`nfTab ${styles.Title}`}>{title}</div>
          <button
            type="button"
            className={styles.Close}
            onClick={onClose}
            aria-label={intl.formatMessage({
              id: "j0v49B",
              description: "Label for the button that closes a picker sheet.",
              defaultMessage: "Close",
            })}
          >
            &#x2715;
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

// A trigger that opens arbitrary content in the bottom sheet.
export function SheetTrigger({
  label,
  disabled,
  focusSearch,
  openOnMount = false,
  children,
}: {
  label: ReactNode;
  disabled?: boolean;
  // Start open, for when the tap that led here already asked for the list.
  openOnMount?: boolean;
  // Open with the keyboard up in the sheet's search field, for long lists.
  focusSearch?: boolean;
  // Receives a function that closes the sheet.
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(openOnMount);
  const close = () => setOpen(false);
  const standIn = useRef<HTMLInputElement>(null);

  // iOS only raises the keyboard for a focus made during the tap, and the
  // sheet's search field doesn't exist yet then. Focus a hidden stand-in in
  // the tap, then hand focus to the real field once the sheet is up; the
  // keyboard stays open across the handover.
  function openSheet() {
    if (focusSearch) {
      const input = document.createElement("input");
      input.setAttribute("aria-hidden", "true");
      input.style.cssText =
        "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;";
      document.body.appendChild(input);
      input.focus();
      standIn.current = input;
    }
    setOpen(true);
  }

  useEffect(() => {
    if (!open || !focusSearch) {
      return;
    }
    let frame = 0;
    let tries = 0;
    const handOver = () => {
      const search = document.querySelector<HTMLInputElement>(
        '[role="dialog"] input[type="search"]',
      );
      if (search || tries > 60) {
        // Don't let iOS scroll the page to the field mid-open.
        search?.focus({ preventScroll: true });
        standIn.current?.remove();
        standIn.current = null;
        return;
      }
      tries++;
      frame = requestAnimationFrame(handOver);
    };
    frame = requestAnimationFrame(handOver);
    return () => {
      cancelAnimationFrame(frame);
      standIn.current?.remove();
      standIn.current = null;
    };
  }, [open, focusSearch]);

  return (
    <>
      <button
        type="button"
        className={styles.Trigger}
        onClick={openSheet}
        disabled={disabled}
        aria-haspopup="dialog"
        data-part="trigger"
      >
        <span>{label}</span>
        <span
          className={styles.Chevron}
          aria-hidden="true"
          data-part="chevron"
        />
      </button>
      {open ? (
        <SheetFrame title={label} onClose={close} tall>
          <div className={styles.Body}>{children(close)}</div>
        </SheetFrame>
      ) : null}
    </>
  );
}

function Sheet<T extends string>({
  title,
  items,
  onClose,
  onSelect,
}: {
  title: ReactNode;
  items: PickerItem<T>[];
  onClose: () => void;
  onSelect: (id: T) => void;
}) {
  // On the phone a long, searchable list is a full page (lit title line,
  // ‹ back), like the component picker; short ones stay bottom sheets. Only
  // at phone width: the TV's tactical tiles use these sheets too, and keep
  // their fitted window.
  const phone =
    usePhonePicker() &&
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 44rem)").matches;
  return (
    <SheetFrame
      title={title}
      onClose={onClose}
      tall={phone && items.length > SEARCH_THRESHOLD}
    >
      <SheetList items={items} onSelect={onSelect} />
    </SheetFrame>
  );
}

// The searchable list of a picker sheet, for pages that hold more than the list.
export function SheetList<T extends string>({
  items,
  onSelect,
}: {
  items: PickerItem<T>[];
  onSelect: (id: T) => void;
}) {
  const intl = useIntl();
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const searchable = items.length > SEARCH_THRESHOLD;

  useEffect(() => {
    // Don't raise the keyboard on touch screens.
    if (!window.matchMedia("(pointer: coarse)").matches) {
      searchRef.current?.focus();
    }
  }, []);

  const needle = query.trim().toLowerCase();
  const visible = needle
    ? items.filter((item) => {
        const text =
          item.searchText ??
          (typeof item.label === "string" ? item.label : item.id);
        return text.toLowerCase().includes(needle);
      })
    : items;

  return (
    <>
      {searchable ? (
        <input
          ref={searchRef}
          className={styles.Search}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={intl.formatMessage({
            id: "yJZeNG",
            description: "Placeholder for the search field in a picker sheet.",
            defaultMessage: "Search",
          })}
        />
      ) : null}
      <div className={styles.List}>
        {visible.map((item) => (
          <button
            key={item.id}
            type="button"
            className={styles.Row}
            onClick={() => onSelect(item.id)}
          >
            {item.icon ? (
              <span className={styles.Icon}>{item.icon}</span>
            ) : null}
            <span className={styles.Text}>
              <span className={styles.Name}>{item.label}</span>
              {item.secondary ? (
                <span className={styles.Secondary}>{item.secondary}</span>
              ) : null}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
