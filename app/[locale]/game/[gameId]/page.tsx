import Link from "next/link";
import Conditional from "../../../../src/components/Conditional/Conditional";
import { getIntl } from "../../../../src/util/server";
import ControlButtons from "./ControlButtons";
import FactionLinks from "./FactionLinks";
import styles from "./game-page.module.scss";

export default async function Page({
  params,
}: PageProps<"/[locale]/game/[gameId]">) {
  const { gameId, locale } = await params;

  const intl = await getIntl(locale);

  return (
    <div className={styles.GamePage}>
      <ControlButtons />
      <div className={styles.Column}>
        <FactionLinks />
        <div className={styles.Views}>
          <Link
            href={`/game/${gameId}/main`}
            className={`primary ${styles.MainScreen}`}
          >
            {intl.formatMessage({
              id: "yBACfb",
              description:
                "Text on a button that opens the main screen of the assistant.",
              defaultMessage: "Main Screen",
            })}
          </Link>
          <Conditional appSection="OBJECTIVES">
            <Link
              href={`/game/${gameId}/objectives`}
              className={`outline ${styles.ObjectiveView}`}
            >
              {intl.formatMessage({
                id: "9m91nk",
                description:
                  "Text on a button that opens the objective view of the assistant.",
                defaultMessage: "Objective View",
              })}
            </Link>
          </Conditional>
        </div>
      </div>
    </div>
  );
}
