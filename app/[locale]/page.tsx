import { cookies } from "next/headers";
import Link from "next/link";
import { getIntl } from "../../src/util/server";
import ArchiveSVG from "../../src/icons/ui/Archive";
import HeartSVG from "../../src/icons/ui/Heart";
import MapBuilderSVG from "../../src/icons/ui/MapBuilder";
import StatsSVG from "../../src/icons/ui/Stats";
import styles from "./home-page.module.scss";
import JoinGame from "./JoinGame";
import ResumeGame from "./ResumeGame";
import SupportSection from "./SupportSection";

export default async function Page({ params }: PageProps<"/[locale]">) {
  const prevGameId = (await cookies()).get("gameid")?.value;

  const { locale } = await params;

  const intl = await getIntl(locale);

  return (
    <div className={styles.Page}>
      <div className={styles.Column}>
        <h1 className={styles.Tagline}>
          {intl.formatMessage({
            id: "m6nb4H",
            defaultMessage: "The best way to play Twilight Imperium",
            description: "Tag line on the home page for TI Assistant.",
          })}
        </h1>
        <p className={styles.Description}>
          {intl.formatMessage({
            id: "l02mfP",
            defaultMessage:
              "TI Assistant keeps track of whose turn it is, how much time has elapsed, and all the other details so you can focus on playing the game.",
            description: "More info on the home page for TI Assistant.",
          })}
        </p>
        <div className={`${styles.Window} ${styles.Play}`}>
          <span className="nf" aria-hidden>
            <i />
          </span>
          <div className="nfTab">
            {intl.formatMessage({
              id: "neonHomePlay",
              defaultMessage: "Play",
              description:
                "Tab title of the home page window with new, resume and join game.",
            })}
          </div>
          <ResumeGame prevGameId={prevGameId} />
          <Link href={"/setup"} className={`primary ${styles.NewGame}`}>
            {intl.formatMessage({
              id: "+HPhsr",
              defaultMessage: "New Game",
              description: "A button that will start a new game.",
            })}
          </Link>
          <JoinGame />
        </div>
        <div className={`${styles.Window} ${styles.More}`}>
          <span className="nf" aria-hidden>
            <i />
          </span>
          <div className="nfTab">
            {intl.formatMessage({
              id: "neonHomeMore",
              defaultMessage: "More",
              description:
                "Tab title of the home page window with archive, stats, map builder and supporters links.",
            })}
          </div>
          <div className={styles.OtherLinks}>
            <Link href={"/archive"} className="outline">
              <span className={styles.Icon}>
                <ArchiveSVG />
              </span>
              {intl.formatMessage({
                id: "zOtJ5A",
                defaultMessage: "Archive",
                description: "A button that will open the archive page.",
              })}
            </Link>
            <Link href={"/stats"} className="outline">
              <span className={styles.Icon}>
                <StatsSVG />
              </span>
              {intl.formatMessage({
                id: "aO0PYJ",
                defaultMessage: "Stats",
                description: "A button that will open the statistics page.",
              })}
            </Link>
            <Link href={"/map-builder"} className="outline">
              <span className={styles.Icon}>
                <MapBuilderSVG />
              </span>
              {intl.formatMessage({
                id: "OAXWRP",
                defaultMessage: "Map Builder",
                description: "A button that will open the map builder.",
              })}
            </Link>
            <Link href={`/supporters`} className="outline">
              <span className={styles.Icon}>
                <HeartSVG />
              </span>
              {intl.formatMessage({
                id: "4Z//RZ",
                defaultMessage: "Supporters",
                description: "A button that will open the supporters page.",
              })}
            </Link>
          </div>
        </div>
        <SupportSection intl={intl} />
      </div>
      <div className={styles.Legal}>
        <div>
          Twilight Imperium Assistant is not affiliated with{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href="https://www.fantasyflightgames.com/en/index/"
          >
            Fantasy&nbsp;Flight&nbsp;Games®
          </a>
        </div>
        <div>
          Twilight Imperium™ and all associated images are the property of{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href="https://www.fantasyflightgames.com/en/index/"
          >
            Fantasy&nbsp;Flight&nbsp;Games®
          </a>
        </div>
      </div>
    </div>
  );
}
