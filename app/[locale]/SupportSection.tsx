import { IntlShape } from "react-intl";
import BuyMeACoffeeSVG from "../../src/icons/ui/BuyMeACoffee";
import GitHubSVG from "../../src/icons/ui/GitHub";
import PatreonSVG from "../../src/icons/ui/Patreon";
import styles from "./home-page.module.scss";

export default function SupportSection({ intl }: { intl: IntlShape }) {
  return (
    <div
      className={styles.SupportLinks}
      role="group"
      aria-label={intl.formatMessage({
        id: "X7zR7a",
        defaultMessage: "Help support TI Assistant",
        description: "Label for a section about helping TI Assistant",
      })}
    >
      <a href={`https://patreon.com/TIAssistant`}>
        <span className={styles.SupportIcon}>
          <PatreonSVG />
        </span>
        {intl.formatMessage({
          id: "wOb6Wx",
          defaultMessage: "Become a Patron",
          description: "A button that will open the Patreon page.",
        })}
      </a>
      <a href={`https://www.buymeacoffee.com/tiassistant`}>
        <span className={styles.SupportIcon}>
          <BuyMeACoffeeSVG />
        </span>
        {intl.formatMessage({
          id: "Alcp4i",
          defaultMessage: "Buy me a coffee",
          description: "A button that will open the Buy me a coffee page.",
        })}
      </a>
      <a href={`https://github.com/ti-assistant/issues/issues`}>
        <span className={styles.SupportIcon}>
          <GitHubSVG />
        </span>
        {intl.formatMessage({
          id: "A5p5qF",
          defaultMessage: "Report Issue",
          description: "A button that will open the Github issues page.",
        })}
      </a>
    </div>
  );
}
