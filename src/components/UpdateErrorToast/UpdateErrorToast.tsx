"use client";

import { FormattedMessage } from "react-intl";
import { useUpdateFailedAt } from "../../util/api/updateError";
import styles from "./UpdateErrorToast.module.scss";

// Shown for a few seconds when the server could not save a change.
export default function UpdateErrorToast() {
  const failedAt = useUpdateFailedAt();
  if (!failedAt) {
    return null;
  }
  return (
    <div key={failedAt} className={styles.Toast} role="alert">
      <FormattedMessage
        id="neonUpdateFailed"
        description="Message shown when a change could not be saved to the game and was reverted."
        defaultMessage="Not saved"
      />
    </div>
  );
}
