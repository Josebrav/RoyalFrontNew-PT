import { useSelector } from "react-redux";
import { t } from "../../i18n/strings";
import { LOCALE } from "../../i18n/locale";
import { GiftBox } from "./giftArt";
import useChristmasGift, { openChristmasGiftModal } from "./useChristmasGift";
import "./christmasGift.css";

const NUMBER_LOCALE = LOCALE === "pt" ? "pt-BR" : LOCALE === "en" ? "en-US" : "es-AR";

/** Regalo en el home (debajo del banner navideño) mientras la Caja de Navidad esté disponible. */
export default function ChristmasGiftCard() {
  const { currentUser } = useSelector((state) => state);
  const { data } = useChristmasGift(currentUser);
  if (data?.state !== "available") return null;

  const chips = Number(data.chips || 0).toLocaleString(NUMBER_LOCALE);
  return (
    <button
      type="button"
      onClick={openChristmasGiftModal}
      className="mt-4 w-full flex items-center gap-4 rounded-xl border border-amber-400/40 bg-gradient-to-r from-red-900/60 via-[#1b1430]/80 to-emerald-900/50 p-4 text-left shadow-lg hover:border-amber-300 transition-colors cursor-pointer"
    >
      <span className="cg-float shrink-0">
        <GiftBox className="w-16 h-16 drop-shadow-[0_0_16px_rgba(250,204,21,0.45)]" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-xs uppercase tracking-[0.2em] text-amber-300">{t("xmasGift.kicker")}</span>
        <span className="block text-white font-semibold text-lg leading-tight">{t("xmasGift.cardTitle")}</span>
        <span className="block text-sm text-on-surface-variant">{t("xmasGift.cardBody").replace("{chips}", chips)}</span>
      </span>
      <span className="gold-gradient shrink-0 rounded-lg px-4 py-2 font-headline-sm text-[#0A0A0F] uppercase tracking-wider">
        {t("xmasGift.open")}
      </span>
    </button>
  );
}
