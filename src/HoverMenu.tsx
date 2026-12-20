"use client";

import {
  CSSProperties,
  PropsWithChildren,
  ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
// @ts-ignore -- @types/react-dom is not installed.
import { createPortal } from "react-dom";
import styles from "./HoverMenu.module.scss";

// TODO: Clean up this component.
// TODO: Ensure that corner tag looks good regardless of which way this opens.

export function ClientOnlyHoverMenu({
  label,
  style,
  borderless,
  buttonStyle = {},
  children,
  renderProps,
  borderColor = "var(--interactive-bg)",
  postContent,
  important,
}: PropsWithChildren<HoverMenuProps>) {
  const [onClient, setOnClient] = useState(false);
  const edged = borderColor !== "var(--interactive-bg)";

  useEffect(() => {
    setOnClient(true);
  }, []);

  if (!onClient) {
    return (
      <div className="hoverParent largeFont" style={buttonStyle}>
        <div
          className={`${styles.hoverLabel} ${edged ? styles.edged : ""}`}
          data-part="hover-label"
          style={{ "--edge-color": borderColor } as CSSProperties}
        >
          {label}
        </div>
      </div>
    );
  }

  return (
    <HoverMenu
      label={label}
      style={style}
      borderless={borderless}
      buttonStyle={buttonStyle}
      borderColor={borderColor}
      renderProps={renderProps}
      postContent={postContent}
      important={important}
    >
      {children}
    </HoverMenu>
  );
}

interface HoverMenuProps {
  renderProps?: (closeFn: () => void) => ReactNode;
  label?: ReactNode;
  style?: CSSProperties;
  borderless?: boolean;
  buttonStyle?: CSSProperties;
  borderColor?: string;
  postContent?: ReactNode;
  important?: boolean;
}

export function HoverMenu({
  label,
  style,
  borderless,
  buttonStyle = {},
  children,
  renderProps,
  borderColor = "var(--interactive-bg)",
  postContent,
  important,
}: PropsWithChildren<HoverMenuProps>) {
  const edged = borderColor !== "var(--interactive-bg)";
  const menu = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const innerMenu = useRef<HTMLDivElement>(null);
  const [direction, setDirection] = useState("down");
  const [side, setSide] = useState("right");
  const [closing, setClosing] = useState(false);
  // Open while hovered, or while focus is inside (a tap, or a click that has
  // not been dismissed yet).
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const open = hovered || focused;

  // The open panel is portalled to the body so no ancestor's overflow can
  // clip it. `anchor` is a fixed box laid exactly over the trigger; the panel
  // is placed inside it the way it used to sit inside the trigger.
  function place() {
    const menuCurrent = menu.current;
    const anchorCurrent = anchor.current;
    const innerCurrent = innerMenu.current;
    if (!menuCurrent || !anchorCurrent || !innerCurrent) {
      return;
    }
    const rect = menuCurrent.getBoundingClientRect();
    anchorCurrent.style.left = `${rect.left}px`;
    anchorCurrent.style.top = `${rect.top}px`;
    anchorCurrent.style.width = `${rect.width}px`;
    anchorCurrent.style.height = `${rect.height}px`;
    setDirection(
      rect.top + innerCurrent.clientHeight > window.innerHeight - 4 &&
        rect.bottom - innerCurrent.clientHeight > 0
        ? "up"
        : "down",
    );
    setSide(
      rect.left + innerCurrent.clientWidth > window.innerWidth - 4 &&
        rect.right - innerCurrent.clientWidth > 0
        ? "left"
        : "right",
    );
  }

  useLayoutEffect(() => {
    if (open) {
      place();
    }
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  function inside(node: Node | null) {
    return (
      !!node &&
      (!!menu.current?.contains(node) || !!anchor.current?.contains(node))
    );
  }

  function closeFn() {
    // :focus-within also holds the menu open, so let go of focus inside it.
    const focusedElement = document.activeElement;
    if (focusedElement instanceof HTMLElement && inside(focusedElement)) {
      focusedElement.blur();
    }
    setHovered(false);
    setFocused(false);
    setClosing(true);
    setTimeout(() => setClosing(false), 200);
  }

  // Touch screens never send mouseleave, so a tap outside the menu (or Escape)
  // closes it without having to pick something.
  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (open && !inside(event.target as Node)) {
        closeFn();
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && open) {
        // Tells a modal underneath that this Escape was used up.
        event.preventDefault();
        closeFn();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  });

  const hoverMenuStyle: CSSProperties & {
    "--local-background": "var(--panel-2)";
    "--border-color": string;
  } = {
    "--local-background": "var(--panel-2)",
    "--border-color": "hoveredBorder",
    position: "absolute",
    zIndex: 1000,
    alignItems: side === "left" ? "flex-end" : "flex-start",
    justifyContent: side === "left" ? "flex-end" : "flex-start",
    top: direction === "down" ? 0 : "auto",
    bottom: direction === "up" ? 0 : "auto",
    // Open menus are a violet neon window over the page: edge and bloom,
    // no drop shadow.
    boxShadow: borderless
      ? undefined
      : "0 0 0 0.0625rem var(--neon-violet), 0 0 0.7rem rgba(180, 140, 255, 0.35)",
    borderRadius: 0,
    backgroundColor: "var(--panel-1)",
    overflow: "visible",
    whiteSpace: "nowrap",
    gap: 0,
    left: side === "right" ? 0 : "auto",
    right: side === "left" ? 0 : "auto",
    // Never narrower than the trigger it covers, or the trigger peeks out.
    minWidth: "100%",
    ...style,
  };

  const buttonDefaultStyle: CSSProperties & {
    "--corner-color": string;
  } = {
    "--corner-color": !important ? borderColor : "var(--accent-color)",
  };

  const classNames =
    "flexColumn hoverInfo" +
    (direction === "up" ? " up" : "") +
    (side === "left" ? " left" : "");

  const panel = (
    <div
      className="hoverParent hover largeFont"
      ref={anchor}
      style={{
        ...buttonDefaultStyle,
        ...buttonStyle,
        position: "fixed",
        zIndex: 3200, // above every modal (GenericModal is 1200 * level)
        left: -9999,
        top: 0,
        width: 0,
        height: 0,
        pointerEvents: "none",
      }}
    >
      <div
        className={classNames}
        style={{ ...hoverMenuStyle, pointerEvents: "auto" }}
        ref={innerMenu}
      >
        {direction === "down" ? (
          <div
            className={`${styles.innerHoverLabel} ${edged ? styles.edged : ""}`}
            style={{ "--edge-color": borderColor } as CSSProperties}
            onClick={(event) => {
              // Tapping the label again closes the menu.
              event.stopPropagation();
              closeFn();
            }}
          >
            {label}
          </div>
        ) : null}
        {direction === "up" && postContent ? postContent : null}
        {renderProps ? renderProps(closeFn) : children}
        {direction !== "up" && postContent ? postContent : null}
        {direction === "up" ? (
          <div
            className={`${styles.innerHoverLabel} ${edged ? styles.edged : ""}`}
            style={{ "--edge-color": borderColor } as CSSProperties}
            onClick={(event) => {
              // Tapping the label again closes the menu.
              event.stopPropagation();
              closeFn();
            }}
          >
            {label}
          </div>
        ) : null}
      </div>
    </div>
  );

  return (
    <div
      className={"hoverParent largeFont" + (open ? " hover" : "")}
      onMouseEnter={() => {
        if (!closing) {
          setHovered(true);
        }
      }}
      onMouseLeave={() => setHovered(false)}
      onClick={() => {
        if (!closing) {
          setHovered(true);
        }
      }}
      onFocus={() => {
        if (!closing) {
          setFocused(true);
        }
      }}
      onBlur={(event) => {
        if (!inside(event.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
      ref={menu}
      style={{ ...buttonDefaultStyle, ...buttonStyle }}
    >
      <div
        className={`${styles.hoverLabel} ${edged ? styles.edged : ""}`}
        data-part="hover-label"
        style={{ "--edge-color": borderColor } as CSSProperties}
      >
        {label}
      </div>
      {open ? createPortal(panel, document.body) : null}
    </div>
  );
}
