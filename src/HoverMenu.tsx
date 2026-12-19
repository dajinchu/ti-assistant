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
  const innerMenu = useRef<HTMLDivElement>(null);
  const [direction, setDirection] = useState("down");
  const [side, setSide] = useState("right");
  const [closing, setClosing] = useState(false);

  const rect = menu.current?.getBoundingClientRect();
  const innerHeight = innerMenu.current?.clientHeight;
  const innerWidth = innerMenu.current?.clientWidth;

  useLayoutEffect(() => {
    // For some reason, need to grab the current here rather than using the
    // "cached version" above.
    const menuCurrent = menu.current as HTMLDivElement;
    const innerCurrent = innerMenu.current as HTMLDivElement;
    const rect = menuCurrent.getBoundingClientRect();
    if (
      rect.top + innerCurrent.clientHeight > window.innerHeight - 4 &&
      rect.bottom - innerCurrent.clientHeight > 0
    ) {
      setDirection("up");
    } else {
      setDirection("down");
    }
    if (
      rect.left + innerCurrent.clientWidth > window.innerWidth - 4 &&
      rect.right - innerCurrent.clientWidth > 0
    ) {
      setSide("left");
    } else {
      setSide("right");
    }
  }, [rect, innerHeight, innerWidth]);

  useEffect(() => {
    function determineDirection() {
      // For some reason, need to grab the current here rather than using the
      // "cached version" above.
      const menuCurrent = menu.current as HTMLDivElement;
      const innerCurrent = innerMenu.current as HTMLDivElement;
      const rect = menuCurrent.getBoundingClientRect();
      if (
        rect.top + innerCurrent.clientHeight > window.innerHeight - 4 &&
        rect.bottom - innerCurrent.clientHeight > 0
      ) {
        setDirection("up");
      } else {
        setDirection("down");
      }
      if (
        rect.left + innerCurrent.clientWidth > window.innerWidth - 4 &&
        rect.right - innerCurrent.clientWidth > 0
      ) {
        setSide("left");
      } else {
        setSide("right");
      }
    }
    window.addEventListener("resize", determineDirection);

    return () => {
      window.removeEventListener("resize", determineDirection);
    };
  }, []);

  function closeFn() {
    if (!menu.current) {
      return;
    }
    menu.current.classList.remove("hover");
    // :focus-within also holds the menu open, so let go of focus inside it.
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && menu.current.contains(focused)) {
      focused.blur();
    }
    setClosing(true);
    setTimeout(() => setClosing(false), 200);
  }

  // Touch screens never send mouseleave, so a tap outside the menu (or Escape)
  // closes it without having to pick something.
  useEffect(() => {
    function isOpen() {
      const current = menu.current;
      return (
        !!current &&
        (current.classList.contains("hover") ||
          current.contains(document.activeElement))
      );
    }
    function onPointerDown(event: PointerEvent) {
      if (isOpen() && !menu.current?.contains(event.target as Node)) {
        closeFn();
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && isOpen()) {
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

  return (
    <div
      className="hoverParent largeFont "
      onMouseEnter={() => {
        if (!menu.current || closing) {
          return;
        }
        menu.current.classList.add("hover");
      }}
      onMouseLeave={() => {
        if (!menu.current) {
          return;
        }
        menu.current.classList.remove("hover");
      }}
      onClick={() => {
        if (!menu.current || closing) {
          return;
        }
        menu.current.classList.add("hover");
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
      <div className={classNames} style={hoverMenuStyle} ref={innerMenu}>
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
}
