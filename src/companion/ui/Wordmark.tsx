import { APP_NAME_EN, APP_NAME_RU } from '../brand';
import { useL } from '../i18n';

/** The app's own name, set as a wordmark. */
export function Wordmark() {
  const L = useL();
  return <span className="lz-wordmark">{L(APP_NAME_RU.toUpperCase(), APP_NAME_EN.toUpperCase())}</span>;
}
