import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDispatch, useSelector } from "react-redux";
import { t } from "../../i18n/strings";
import { LOCALE } from "../../i18n/locale";
import { getUserByEmail } from "../../redux/actions";
import { RARITY } from "../../utils/cosmetics";
import XmasAsset from "../Xmas/xmasAsset";
import { BadgeImage, formatSerial } from "../CommemorativeBadges/badgeUtils";
import { GiftBox, RewardBurst, giftItemIconId } from "./giftArt";
import useChristmasGift, { OPEN_CHRISTMAS_GIFT, claimChristmasGift } from "./useChristmasGift";
import "./christmasGift.css";

const NUMBER_LOCALE = LOCALE === "pt" ? "pt-BR" : LOCALE === "en" ? "en-US" : "es-AR";

const OPEN_ANIMATION_MS = 1400;
const formatChips = (n) => Number(n || 0).toLocaleString(NUMBER_LOCALE);

/**
 * Caja de Navidad (25 dic): aviso al entrar con el regalo y botón "Abrir" (una vez por sesión), y el
 * mismo modal cuando se toca el regalo del home (evento OPEN_CHRISTMAS_GIFT). Al abrir: animación y
 * lo que tocó (fichas, insignia numerada, marco y prenda sorpresa).
 */
export default function ChristmasGiftNotice() {
  const { currentUser } = useSelector((state) => state);
  const dispatch = useDispatch();
  const { data, userId } = useChristmasGift(currentUser);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState("closed"); // closed | opening | result
  const [gift, setGift] = useState(null);
  const [error, setError] = useState("");
  const busy = useRef(false);

  // Aviso automático: una vez por sesión mientras esté disponible.
  useEffect(() => {
    if (!userId || data?.state !== "available") return;
    const key = `rg_xmas_gift_seen_${userId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    setPhase("closed");
    setOpen(true);
  }, [userId, data?.state]);

  // El regalo del home pide abrir el modal.
  useEffect(() => {
    const onOpen = () => {
      setError("");
      setPhase("closed");
      setOpen(true);
    };
    window.addEventListener(OPEN_CHRISTMAS_GIFT, onOpen);
    return () => window.removeEventListener(OPEN_CHRISTMAS_GIFT, onOpen);
  }, []);

  if (!open || !userId) return null;

  const close = () => {
    if (phase === "opening") return;
    setOpen(false);
    setPhase("closed");
    setError("");
  };

  const openBox = async () => {
    if (busy.current) return;
    busy.current = true;
    setError("");
    setPhase("opening");
    const wait = new Promise((r) => setTimeout(r, OPEN_ANIMATION_MS));
    try {
      const [res] = await Promise.all([claimChristmasGift(userId), wait]);
      setGift(res.gift);
      setPhase("result");
      if (res.balance != null && currentUser?.email) dispatch(getUserByEmail(currentUser.email))?.catch?.(() => {});
    } catch (err) {
      await wait;
      setError(err?.response?.data?.message || t("xmasGift.error"));
      setPhase("closed");
    } finally {
      busy.current = false;
    }
  };

  const shown = phase === "result" ? gift : null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4" onClick={close}>
      <div
        className="glass-card rounded-xl p-6 sm:p-8 shadow-2xl relative max-w-md w-full text-center space-y-5 border border-amber-400/40 select-none max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-glow-spot -top-20 -left-20 pointer-events-none"></div>

        {!shown && (
          <>
            <div className="relative mx-auto w-44 h-44 flex items-center justify-center">
              {phase === "opening" && <RewardBurst className="absolute inset-0 w-full h-full cg-burst" />}
              <div className={phase === "opening" ? "cg-shake relative z-10" : "cg-float relative z-10"}>
                <GiftBox className="w-36 h-36 drop-shadow-[0_0_24px_rgba(250,204,21,0.45)]" />
              </div>
            </div>
            <div className="space-y-2 relative z-10">
              <p className="text-xs uppercase tracking-[0.2em] text-amber-300">{t("xmasGift.kicker")}</p>
              <h2 className="font-headline-md text-headline-md text-white">{t("xmasGift.title")}</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">{t("xmasGift.body")}</p>
              {error && <p className="text-sm text-red-400">{error}</p>}
            </div>
            <div className="space-y-2 relative z-10">
              <button
                onClick={openBox}
                disabled={phase === "opening"}
                className="gold-gradient gold-glow gold-glow-hover w-full py-3.5 px-4 rounded-lg font-headline-sm text-headline-sm text-[#0A0A0F] uppercase tracking-wider transition-all duration-300 transform active:scale-[0.98] cursor-pointer disabled:opacity-70 disabled:cursor-wait"
              >
                {phase === "opening" ? t("xmasGift.opening") : t("xmasGift.open")}
              </button>
              {phase === "closed" && (
                <button onClick={close} className="text-sm text-on-surface-variant underline underline-offset-2 cursor-pointer">
                  {t("xmasGift.later")}
                </button>
              )}
            </div>
          </>
        )}

        {shown && <GiftResult gift={shown} sexo={currentUser?.sexo} onClose={close} />}
      </div>
    </div>,
    document.body
  );
}

function Prize({ children, title, subtitle, delay = 0 }) {
  return (
    <div
      className="cg-pop flex items-center gap-3 rounded-lg bg-white/5 border border-white/10 p-3 text-left"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="w-14 h-14 shrink-0 flex items-center justify-center">{children}</div>
      <div className="min-w-0">
        <p className="text-white font-semibold leading-tight">{title}</p>
        {subtitle && <p className="text-xs text-on-surface-variant mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

function GiftResult({ gift, sexo, onClose }) {
  const rarity = RARITY[gift.item?.rarity];
  return (
    <>
      <div className="relative mx-auto w-40 h-40 flex items-center justify-center">
        <RewardBurst className="absolute inset-0 w-full h-full cg-burst" />
        <p className="relative z-10 cg-pop text-3xl font-bold text-amber-300 drop-shadow-[0_0_12px_rgba(250,204,21,0.6)]">
          +{formatChips(gift.chips)}
          <span className="block text-sm font-normal text-white/80">{t("xmasGift.chips")}</span>
        </p>
      </div>
      <div className="space-y-1 relative z-10">
        <h2 className="font-headline-md text-headline-md text-white">{t("xmasGift.resultTitle")}</h2>
        {gift.preview && <p className="text-xs text-amber-300">{t("xmasGift.previewNote")}</p>}
        {gift.vipLevel ? (
          <p className="text-xs text-on-surface-variant">{t("xmasGift.vipNote").replace("{level}", gift.vipLevel)}</p>
        ) : null}
      </div>
      <div className="space-y-2 relative z-10">
        <Prize
          delay={150}
          title={
            <>
              {t("xmasGift.badge")} {gift.badge?.title}{" "}
              {gift.badge?.serial != null && <span className="text-amber-300">{formatSerial(gift.badge.serial)}</span>}
            </>
          }
          subtitle={t("xmasGift.badgeNote")}
        >
          <BadgeImage badgeKey={gift.badge?.key || "christmas_2026"} src={gift.badge?.imageUrl} alt={gift.badge?.title} className="w-14 h-14 object-contain" />
        </Prize>
        <Prize delay={300} title={`${t("xmasGift.frame")} ${gift.frame?.name || t("xmasGift.frameName")}`} subtitle={t("xmasGift.frameNote")}>
          <XmasAsset
            id="xmas_frame_royalgift"
            alt={gift.frame?.name || t("xmasGift.frameName")}
            className="w-14 h-14 object-contain"
            fallback={<span className="block w-12 h-12 rounded-full border-4 border-amber-400 shadow-[0_0_12px_rgba(250,204,21,0.6)]" />}
          />
        </Prize>
        <Prize
          delay={450}
          title={
            <>
              {gift.item?.name}{" "}
              {rarity && (
                <span className="text-xs font-normal" style={{ color: rarity.color }}>
                  ({rarity.label})
                </span>
              )}
            </>
          }
          subtitle={gift.item?.granted ? t("xmasGift.itemReady") : t("xmasGift.itemSoon")}
        >
          <XmasAsset
            id={giftItemIconId(gift.item?.id, sexo)}
            alt={gift.item?.name}
            className="w-14 h-14 object-contain"
            fallback={<GiftBoxMini />}
          />
        </Prize>
      </div>
      <button
        onClick={onClose}
        className="gold-gradient gold-glow gold-glow-hover w-full py-3.5 px-4 rounded-lg font-headline-sm text-headline-sm text-[#0A0A0F] uppercase tracking-wider transition-all duration-300 transform active:scale-[0.98] cursor-pointer relative z-10"
      >
        {t("xmasGift.great")}
      </button>
    </>
  );
}

function GiftBoxMini() {
  return <GiftBox className="w-12 h-12" />;
}
