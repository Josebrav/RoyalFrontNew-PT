import { useEffect, useState } from "react";
import { t } from "../../i18n/strings";
import { xmasCountdownTarget } from "../../utils/xmasTheme";
import XmasAsset from "./xmasAsset";

const pad = (n) => String(n).padStart(2, "0");

function splitMs(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

function Unit({ value, label }) {
  return (
    <div className="xmas-count-box">
      <span className="xmas-count-num">{value}</span>
      <span className="xmas-count-label">{label}</span>
    </div>
  );
}

// Banner del inicio con cuenta regresiva a Navidad y después a Año Nuevo (hora Argentina).
// Fondo: xmas_banner_home / xmas_banner_mobile en el bucket S3 (utils/assetUrl.js); sin imagen, un degradé en CSS.
export default function XmasBanner() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const { kind, year, target } = xmasCountdownTarget(now);
  const left = target ? splitMs(target - now) : null;
  const teaser = kind === "eventStart";
  const label = teaser ? t("xmas.countEventStart") : kind === "christmas" ? t("xmas.countChristmas") : t("xmas.countNewYear");

  return (
    <section className="xmas-banner" aria-label={t("xmas.title")}>
      <XmasAsset id="xmas_banner_home" className="xmas-banner-img hidden md:block" />
      <XmasAsset id="xmas_banner_mobile" className="xmas-banner-img md:hidden" />
      <div className="xmas-banner-shade" aria-hidden="true" />
      <div className="xmas-banner-content">
        <div className="min-w-0">
          <h2 className="xmas-banner-title">
            {kind === "newYearDone" ? t("xmas.happyNewYear").replace("{year}", year) : teaser ? t("xmas.teaserTitle") : t("xmas.title")}
          </h2>
          <p className="xmas-banner-sub">{teaser ? t("xmas.teaserSubtitle") : t("xmas.subtitle")}</p>
        </div>
        {left && (
          <div className="flex flex-col items-center md:items-end gap-1.5 flex-shrink-0" role="timer" aria-live="off">
            <span className="xmas-count-title">{label}</span>
            <div className="flex gap-1.5 sm:gap-2">
              <Unit value={left.days} label={t("xmas.days")} />
              <Unit value={pad(left.hours)} label={t("xmas.hours")} />
              <Unit value={pad(left.minutes)} label={t("xmas.minutes")} />
              <Unit value={pad(left.seconds)} label={t("xmas.seconds")} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
