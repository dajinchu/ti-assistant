import Link from "next/link";
import { getIntl } from "../../../../src/util/server";
import styles from "./game-not-found.module.scss";

export default async function GameNotFound({
  gameId,
  locale,
}: {
  gameId: string;
  locale: string;
}) {
  const intl = await getIntl(locale);

  return (
    <div className={styles.NotFound}>
      <div className={styles.Title}>
        {intl.formatMessage({
          id: "ze9+bb",
          description:
            "Heading shown when no game exists for the id in the URL.",
          defaultMessage: "Game not found",
        })}
      </div>
      <div className={styles.Id}>{gameId}</div>
      <Link href="/" className="primary">
        {intl.formatMessage({
          id: "l6QeQP",
          description: "Text on a button that goes back to the home page.",
          defaultMessage: "Home",
        })}
      </Link>
    </div>
  );
}
