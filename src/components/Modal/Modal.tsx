import { PropsWithChildren, ReactNode, use, useRef } from "react";
import { useIntl } from "react-intl";
import { ModalCloseContext } from "../GenericModal/GenericModal";
import { CSSTransition } from "react-transition-group";
import styles from "./Modal.module.scss";
import { useEscapeToClose } from "../../util/useEscapeToClose";

interface ModalProps {
  closeMenu?: () => void;
  level?: number;
  title?: ReactNode;
  visible: boolean;
}

export default function Modal({
  children,
  closeMenu,
  level,
  title,
  visible,
}: PropsWithChildren<ModalProps>) {
  const zIndex = 900 * (level ?? 1);
  useEscapeToClose(visible, closeMenu);
  const nodeRef = useRef<HTMLDivElement>(null);
  const innerNodeRef = useRef<HTMLDivElement>(null);

  function onExited() {
    if (!nodeRef.current) {
      return;
    }
    nodeRef.current.style.visibility = "hidden";
  }
  function onEnter() {
    if (!nodeRef.current) {
      return;
    }
    nodeRef.current.style.visibility = "visible";
  }
  function closeModal(e: React.MouseEvent<HTMLDivElement, MouseEvent>) {
    e.stopPropagation();
    if (closeMenu) {
      closeMenu();
    }
  }
  return (
    <CSSTransition
      in={visible}
      timeout={200}
      classNames="fade"
      onEnter={onEnter}
      onExited={onExited}
      nodeRef={nodeRef}
    >
      <div
        ref={nodeRef}
        className={`${styles.Modal} ${visible ? styles.shown : ""}`}
        style={{ zIndex: zIndex + 3 }}
      >
        <div className={styles.Overlay} onClick={closeModal}></div>
        <CSSTransition
          in={visible}
          timeout={300}
          classNames="modal"
          nodeRef={innerNodeRef}
        >
          <div className={styles.Content} ref={innerNodeRef}>
            <div className={styles.Header}>
              {closeMenu ? (
                <div
                  className={styles.CloseButton}
                  style={{
                    zIndex: zIndex + 3,
                  }}
                  onClick={closeModal}
                >
                  &#x2715;
                </div>
              ) : null}
              <div className={styles.Title}>{title}</div>
            </div>
            <div
              className={styles.Body}
              onClick={(event) => event.stopPropagation()}
            >
              {children}
            </div>
          </div>
        </CSSTransition>
      </div>
    </CSSTransition>
  );
}

export function ModalContent({
  children,
  fullScreenOnMobile,
  title,
}: PropsWithChildren<{ fullScreenOnMobile?: boolean; title: ReactNode }>) {
  const intl = useIntl();
  const close = use(ModalCloseContext);
  return (
    <div
      className={`${styles.ModalContent} ${fullScreenOnMobile ? styles.FullScreenOnMobile : ""}`}
      data-modal-close={close ? "" : undefined}
      data-fullscreen-mobile={fullScreenOnMobile ? "" : undefined}
    >
      <div className={styles.Content}>
        <span className="nf" data-close={close ? "" : undefined} aria-hidden>
          <i />
        </span>
        {close ? (
          <button
            type="button"
            className={styles.FrameClose}
            onClick={(event) => {
              event.stopPropagation();
              close();
            }}
            aria-label={intl.formatMessage({
              id: "j0v49B",
              description: "Label for the button that closes a picker sheet.",
              defaultMessage: "Close",
            })}
          >
            &#x2715;
          </button>
        ) : null}
        <div className={styles.Header}>
          <div className={styles.Title}>{title}</div>
        </div>
        <div
          className={styles.Body}
          onClick={(event) => event.stopPropagation()}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
