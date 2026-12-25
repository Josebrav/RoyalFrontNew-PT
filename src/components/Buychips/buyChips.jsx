import { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import API_URL from '../../api/rutaApi';
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import Swal from "sweetalert2";
import { useNavigate, useSearchParams } from "react-router-dom";
import RankBadge from "../ui/RankBadge/rankBadge";
import { RANK_META } from "../../utils/rank";
import useRankStatus from "../../utils/useRankStatus";

// Import local image assets representing chip packages
import quinientosmil from "../../assets/500000.webp";
import millon from "../../assets/millon.webp";
import cincomillones from "../../assets/5millones.webp";
import quincemillones from "../../assets/15millones.webp";
import cincuentamillones from "../../assets/50millones.webp";
import doscincuenta from "../../assets/250millones.webp";
import billon from "../../assets/1billon.webp";
import veinticeisb from "../../assets/26billones.webp";
import { useAuth } from "../../context/oauthContext";
import {
  PayPalLogo,
  MercadoPagoLogo,
  ApplePayLogo,
  GooglePayLogo,
  KlarnaLogo,
  NubankLogo,
  PicPayLogo,
  PixLogo,
} from "../ui/PaymentLogos";
import { XSOLLA_COUNTRY_BY_REGION, XSOLLA_LOCAL_CURRENCY, formatXsollaPlatform, xsollaCurrencyText } from "../../utils/xsollaMethods";
import EditableImage from "../ui/EditableImage";
import { LOCALE } from "../../i18n/locale";

// País desde el que se paga: lo decide el backend por la IP de conexión (GET /payments/region) y
// cada jugador solo ve las opciones de su país; solo los admins pueden cambiarlo para probar. Mercado
// Pago tiene una cuenta vendedora por país y cada una solo cobra en su moneda; PayPal cobra en EUR
// en España y en USD en el resto. Las tasas son las mismas que MERCADOPAGO_COUNTRY_CONFIG en el
// backend (payments.service.ts), que es quien decide el precio real: si cambiás una, cambiá la otra.
const PAYMENT_REGIONS = {
  ar: { label: "Argentina", mercadoPago: { country: "ar", currency: "ARS", rate: 1000, symbol: "$" }, paypalCurrency: "USD" },
  co: { label: "Colombia", mercadoPago: { country: "co", currency: "COP", rate: 5200, symbol: "$" }, paypalCurrency: "USD" },
  mx: { label: "México", mercadoPago: { country: "mx", currency: "MXN", rate: 20, symbol: "$" }, paypalCurrency: "USD" },
  es: { label: "España", mercadoPago: null, paypalCurrency: "EUR" },
  br: { label: "Brasil", mercadoPago: null, asaas: true, paypalCurrency: "USD" },
  other: { label: "Otro país", mercadoPago: null, paypalCurrency: "USD" },
};
const REGION_ORDER = ["ar", "co", "mx", "es", "br", "other"];

const PAYPAL_SYMBOLS = { USD: "US$", EUR: "€" };

// Medios de Xsolla por país (los manda el backend en GET /xsolla/methods): cómo se ve cada botón.
// PayPal y Mercado Pago no van por Xsolla: solo con nuestras integraciones propias (botones de arriba).
// Con logo oficial (Simple Icons) donde existe; el resto, ícono genérico + nombre. `color` es el del
// botón de pagar.
const XSOLLA_METHOD_VISUALS = {
  nequi: { icon: "smartphone", bg: "#200020", color: "#da0081" },
  pse: { icon: "account_balance", bg: "#003a70", color: "#003a70" },
  bancolombia: { icon: "account_balance", bg: "#fdda24", iconColor: "#000000", color: "#2c2a29" },
  efecty: { icon: "storefront", bg: "#ffd200", iconColor: "#000000", color: "#e2b100" },
  card: { icon: "credit_card", bg: "#334155", color: "#334155" },
  "google-pay": { Logo: GooglePayLogo, bg: "#ffffff", logoClass: "w-6 h-6", color: "#1f1f1f" },
  "apple-pay": { Logo: ApplePayLogo, bg: "#ffffff", logoClass: "w-6 h-6", color: "#000000" },
  pix: { Logo: PixLogo, bg: "#ffffff", logoClass: "w-5 h-5", color: "#32bcad" },
  "boleto-flash": { icon: "receipt_long", bg: "#1e293b", color: "#1e293b" },
  picpay: { Logo: PicPayLogo, bg: "#ffffff", logoClass: "w-5 h-5", color: "#21c25e" },
  nupay: { Logo: NubankLogo, bg: "#ffffff", logoClass: "w-5 h-5", color: "#820ad1" },
  bizum: { icon: "smartphone", bg: "#05a6b9", color: "#05a6b9" },
  // Simple Icons solo tiene el logo de la empresa (Paysafe), no el de Paysafecard: ícono de ticket.
  paysafecard: { icon: "confirmation_number", bg: "#008ac9", color: "#008ac9" },
  klarna: { Logo: KlarnaLogo, bg: "#ffb3c7", logoClass: "w-4 h-4", logoColor: "#0b051d", color: "#0b051d" },
  "online-banking": { icon: "account_balance", bg: "#475569", color: "#475569" },
  oxxo: { icon: "storefront", bg: "#e4002b", color: "#e4002b" },
  spei: { icon: "account_balance", bg: "#1f4e79", color: "#1f4e79" },
  cash: { icon: "payments", bg: "#15803d", color: "#15803d" },
};
const XSOLLA_PREFIX = "xsolla:";

// Pago de Xsolla en curso: se guarda antes de ir a Pay Station para saber, al volver con el botón
// "atrás" del navegador (o recargando /chips), qué pago cancelar. sessionStorage puede fallar
// (modo privado, bloqueado): en ese caso solo se pierde el aviso, nunca se rompe la página.
const XSOLLA_PENDING_KEY = "royal_xsolla_pending";
// Más viejo que esto ya lo vence el backend solo: se descarta sin avisar.
const XSOLLA_PENDING_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const XSOLLA_OK_STATUSES = ["done", "success", "processing", "created"];
function readXsollaPending() {
  try {
    const value = JSON.parse(sessionStorage.getItem(XSOLLA_PENDING_KEY) || "null");
    return value?.payId && Date.now() - Number(value.ts || 0) < XSOLLA_PENDING_MAX_AGE_MS ? value : null;
  } catch {
    return null;
  }
}
function saveXsollaPending(payId) {
  try {
    sessionStorage.setItem(XSOLLA_PENDING_KEY, JSON.stringify({ payId, ts: Date.now() }));
  } catch {
    /* sin sessionStorage: no hay aviso al volver */
  }
}
function clearXsollaPending() {
  try {
    sessionStorage.removeItem(XSOLLA_PENDING_KEY);
  } catch {
    /* nada que limpiar */
  }
}

function XsollaMethodIcon({ methodKey }) {
  const v = XSOLLA_METHOD_VISUALS[methodKey] || { icon: "payments", bg: "#475569" };
  const Logo = v.Logo;
  return (
    <span className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: v.bg }}>
      {Logo ? (
        <Logo className={v.logoClass || "w-5 h-5"} {...(v.logoColor ? { color: v.logoColor } : {})} />
      ) : (
        <span className="material-symbols-outlined text-[18px]" style={{ color: v.iconColor || "#ffffff" }}>
          {v.icon}
        </span>
      )}
    </span>
  );
}
const OFFER_LINK_KEY = "royal_offer_link";

// "Fichas base" de la promo: lo que da la tasa de siempre (500.000 fichas por dólar o euro, 500 por
// peso). Cada paquete muestra su bonus (+X%) y el total que recibe, que es lo que se acredita.
const BASE_CHIPS_PER_UNIT = { USD: 500_000, EUR: 500_000, ARS: 500, BRL: 100_000 };

// Client id de PayPal: tiene que ser del mismo entorno (sandbox o live) que PAYPAL_MODE
// en el backend. Sin él no se muestra PayPal, en vez de caer a un id fijo de otro entorno.
const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID;

// Tilde en la esquina de una opción elegida.
function StepBadge({ n, color }) {
  return (
    <span
      className="inline-flex w-5 h-5 mr-1.5 rounded-full items-center justify-center text-[0.6875rem] font-black text-white align-middle"
      style={{ background: color, boxShadow: `0 0 10px ${color}` }}
    >
      {n}
    </span>
  );
}

function SelectedMark() {
  return (
    <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-primary flex items-center justify-center shadow-md">
      <span className="material-symbols-outlined text-[13px] text-[#0A0A0F] font-bold">check</span>
    </span>
  );
}

// Paquetes de fichas por moneda, solo para mostrar. El backend tiene el catálogo real
// (RoyalGamesBackend/src/modules/payments/chip-packages.ts) y decide fichas y precio a partir del
// `id`: si cambiás algo acá, cambialo también allá. USD: PayPal en dólares y Mercado Pago
// Colombia/México (convertido a su moneda). EUR: PayPal España. ARS: Mercado Pago Argentina.
// Cada imagen trae dibujada su cantidad de fichas: se muestra solo en el paquete cuyas fichas base
// coinciden exacto con ese número. Los demás quedan sin imagen hasta que haya una con su número.
const IMAGE_BY_BASE_CHIPS = {
  500_000: quinientosmil,
  1_000_000: millon,
  5_000_000: cincomillones,
  15_000_000: quincemillones,
  50_000_000: cincuentamillones,
  250_000_000: doscincuenta,
  1_000_000_000: billon,
  2_600_000_000: veinticeisb,
};
// 2026-11-18: todos los paquetes dan 50% más (igual que el backend). `offerChips` es el valor de
// antes: las ofertas express (ej. la 6x1 de lau) multiplican ese, así se ven y acreditan igual que antes.
const PACKAGE_BOOST = 1.5;
const tiers = (currency, firstId, rows) =>
  rows.map(([price, chips], i) => ({ id: firstId + i, currency, price, chips: Math.round(chips * PACKAGE_BOOST), offerChips: chips }));

// Paquetes que ya no se venden (el backend los rechaza, ver RETIRED_PACKAGE_IDS en chip-packages.ts).
// Siguen en el catalogo para no correr los ids de los demas. 301 = ARS 100 (2026-12-25).
const RETIRED_PACKAGE_IDS = new Set([301]);

const CHIP_CATALOG = {
  USD: tiers("USD", 101, [[1, 2_500_000], [5, 15_000_000], [10, 40_000_000], [50, 250_000_000],
    [100, 600_000_000], [200, 1_500_000_000], [500, 7_500_000_000], [1000, 20_000_000_000]]),
  EUR: tiers("EUR", 201, [[1, 3_000_000], [5, 20_000_000], [10, 50_000_000], [50, 300_000_000],
    [100, 750_000_000], [200, 2_000_000_000], [500, 10_000_000_000], [1000, 25_000_000_000]]),
  // Argentina: 20% más de fichas que el equivalente en dólares.
  ARS: tiers("ARS", 301, [[100, 120_000], [500, 900_000], [1_000, 3_000_000], [5_000, 18_000_000],
    [10_000, 60_000_000], [100_000, 900_000_000], [500_000, 6_000_000_000], [1_000_000, 18_000_000_000]]),
  // Brasil (Asaas): mismas fichas que los paquetes de USD, con precios redondos en reales.
  BRL: tiers("BRL", 401, [[5, 2_500_000], [25, 15_000_000], [50, 40_000_000], [250, 250_000_000],
    [500, 600_000_000], [1000, 1_500_000_000], [2500, 7_500_000_000], [5000, 20_000_000_000]]),
};

// Porcentaje de bonus: cuánto más que las fichas base da el paquete.
const baseChipsOf = (chip) => chip.price * BASE_CHIPS_PER_UNIT[chip.currency];
const promoPercentOf = (chip) => Math.round((chip.chips / baseChipsOf(chip) - 1) * 100);

// Mismos tipos que puede devolver ChipsService.getHistory (backend) — usado tanto para las
// opciones del filtro como (junto con el signo de item.chips) para el ícono/color de cada fila.
const HISTORY_TYPE_LABELS = {
  deposit: "Depósito",
  welcome: "Bono de Bienvenida",
  admin_adjustment: "Ajuste Administrativo",
  referral: "Bono de Referido",
  promo: "Promoción",
  prize: "Premio",
  gift_sent: "Regalo Enviado",
  gift_received: "Regalo Recibido",
  mission: "Premio de Misión",
  free_recharge: "Primera recarga gratis",
  event: "Premio de Navidad",
};

// Primera recarga gratis (backend: payments/free-recharge.service.ts): cuentas de hasta el 6/12/2026 que
// nunca recargaron se llevan gratis un paquete de hasta US$10 / $10.000 pesos, sin pasarela ni datos.
const FREE_TEXT = {
  es: {
    title: "¡Tu primera recarga es gratis!",
    popup: "Elegí un paquete de hasta US$10 (o $10.000 pesos) y te lo regalamos. No tenés que pagar ni poner ningún dato.",
    popupOk: "¡Quiero mis fichas!",
    banner: "Elegí cualquier paquete marcado como GRATIS: no tenés que pagar ni poner ningún dato.",
    badge: "Gratis",
    free: "GRATIS",
    button: "Recargar gratis",
    note: "Tu primera recarga corre por nuestra cuenta: tocá el botón y las fichas se acreditan al instante.",
    loading: "Acreditando tus fichas...",
    okTitle: "¡Fichas acreditadas!",
    okText: (n) => `Se acreditaron ${n} fichas en tu cuenta. ¡Que las disfrutes!`,
    okButton: "¡A jugar!",
    errTitle: "No se pudo acreditar",
    errText: "Probá de nuevo en un momento.",
  },
  pt: {
    title: "Sua primeira recarga é grátis!",
    popup: "Escolha um pacote de até US$10 (ou R$50) e nós te damos de presente. Você não precisa pagar nem preencher nenhum dado.",
    popupOk: "Quero minhas fichas!",
    banner: "Escolha qualquer pacote marcado como GRÁTIS: você não precisa pagar nem preencher nenhum dado.",
    badge: "Grátis",
    free: "GRÁTIS",
    button: "Recarregar grátis",
    note: "Sua primeira recarga é por nossa conta: toque no botão e as fichas são creditadas na hora.",
    loading: "Creditando suas fichas...",
    okTitle: "Fichas creditadas!",
    okText: (n) => `Foram creditadas ${n} fichas na sua conta. Divirta-se!`,
    okButton: "Jogar!",
    errTitle: "Não foi possível creditar",
    errText: "Tente de novo em um momento.",
  },
  en: {
    title: "Your first top-up is free!",
    popup: "Pick a package of up to US$10 and it's on us. No payment and no details needed.",
    popupOk: "Get my chips!",
    banner: "Pick any package marked FREE: no payment and no details needed.",
    badge: "Free",
    free: "FREE",
    button: "Top up for free",
    note: "Your first top-up is on us: tap the button and the chips are credited instantly.",
    loading: "Crediting your chips...",
    okTitle: "Chips credited!",
    okText: (n) => `${n} chips were credited to your account. Enjoy!`,
    okButton: "Let's play!",
    errTitle: "Could not credit the chips",
    errText: "Please try again in a moment.",
  },
};
const FT = FREE_TEXT[LOCALE] || FREE_TEXT.es;

export default function BuyChips() {
  const navigate = useNavigate();
  const auth = useAuth();
  const [searchParams] = useSearchParams();
  const { currentUser } = useSelector((state) => state);
  const viewerIsAdmin = currentUser?.role === "admin";
  // Xsolla: se piden sus medios con sesión iniciada y el backend decide si se muestran (enabled):
  // a todos con Xsolla en modo real; en modo prueba solo a admins y mods.
  const xsollaAvailable = !!currentUser?.id;
  // Rango en dólares + % de fichas extra en cada compra (sistema de rangos, ver /rangos).
  const rankStatus = useRankStatus(currentUser?.id);
  const nextRank = rankStatus?.nextRank ? RANK_META[rankStatus.nextRank] : null;
  const rankProgressPercentage = rankStatus?.nextThreshold
    ? Math.min(Math.round((rankStatus.points / rankStatus.nextThreshold) * 100), 100)
    : 100;
  const rankBonusPercent = rankStatus?.bonusPercent || 0;
  const withRankBonus = (chips) => Number(chips || 0) + Math.floor((Number(chips || 0) * rankBonusPercent) / 100);
  const [selectedChip, setSelectedChip] = useState(CHIP_CATALOG.USD[0]);

  // Los botones de PayPal se ven bien sobre el fondo oscuro, pero el formulario de tarjeta que
  // despliegan tiene texto oscuro: el fondo blanco se pone solo mientras ese formulario está abierto
  // (se nota porque la zona de PayPal crece mucho más que la altura de los dos botones).
  const paypalBoxRef = useRef(null);
  const [paypalFormOpen, setPaypalFormOpen] = useState(false);
  
  // Navigation tabs state: "deposit", "history"
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") === "history" ? "history" : "deposit");
  
  // Active payment method: "paypal" o "mercadopago". Tarjeta y cripto se sacaron porque
  // eran simuladas (no cobraban nada); vuelven cuando haya una pasarela real detrás.
  const [paymentMethod, setPaymentMethod] = useState("paypal");

  // Real payment history from database
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyTypeFilter, setHistoryTypeFilter] = useState("all");
  // Se incrementa para volver a pedir el historial (ej. después de cancelar un pago de Xsolla).
  const [historyVersion, setHistoryVersion] = useState(0);

  // País de pago: el que detecta el backend por la IP (el mismo que valida al crear la orden). Si
  // no responde, "Otro país" (PayPal en dólares). Solo un admin puede elegir otro para probar.
  const [detectedRegion, setDetectedRegion] = useState(null);
  const [regionLoading, setRegionLoading] = useState(true);
  const [chosenRegion, setChosenRegion] = useState(null);
  useEffect(() => {
    let cancelled = false;
    axios
      .get(`${API_URL}/payments/region`)
      .then(({ data }) => !cancelled && setDetectedRegion(PAYMENT_REGIONS[data?.region] ? data.region : "other"))
      .catch(() => !cancelled && setDetectedRegion("other"))
      .finally(() => !cancelled && setRegionLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);
  const region = (viewerIsAdmin && chosenRegion) || detectedRegion || "other";
  const regionConfig = PAYMENT_REGIONS[region];
  const mercadoPago = regionConfig.mercadoPago;
  const paypalCurrency = regionConfig.paypalCurrency;

  // Asaas dado de baja (2026-12-01): en Brasil se paga con los medios de Xsolla (PIX, Boleto...).
  const asaasAvailable = false;

  // Medios de Xsolla del país (en prueba: solo admins y mods). El backend decide el país por la IP;
  // solo a un admin le respeta el que eligió arriba, y valida el medio de nuevo al crear el pago.
  const xsollaCountry = XSOLLA_COUNTRY_BY_REGION[region] || "OTHER";
  const [xsolla, setXsolla] = useState({ country: null, currency: null, methods: [], prices: {}, packageIds: null });
  useEffect(() => {
    const none = { country: null, currency: null, methods: [], prices: {}, packageIds: null };
    if (!xsollaAvailable || regionLoading) {
      setXsolla(none);
      return;
    }
    let cancelled = false;
    axios
      .get(`${API_URL}/xsolla/methods`, { params: viewerIsAdmin ? { country: xsollaCountry } : {} })
      .then(({ data }) => {
        if (cancelled) return;
        setXsolla(
          data?.enabled
            ? {
                country: data.country,
                currency: data.currency,
                methods: data.methods || [],
                prices: data.prices || {},
                // Paquetes que Xsolla vende en el país (ej. Argentina sin los de 50 y 200 dólares).
                packageIds: Array.isArray(data.packageIds) ? data.packageIds : null,
              }
            : none,
        );
      })
      .catch(() => !cancelled && setXsolla(none));
    return () => {
      cancelled = true;
    };
  }, [xsollaAvailable, viewerIsAdmin, xsollaCountry, regionLoading]);
  const selectedXsollaKey = String(paymentMethod).startsWith(XSOLLA_PREFIX) ? paymentMethod.slice(XSOLLA_PREFIX.length) : null;
  const selectedXsolla = xsolla.methods.find((m) => m.key === selectedXsollaKey) || null;

  // Medio de pago por defecto al cambiar de país: Mercado Pago donde existe; si no, el primer medio
  // local de Xsolla (ej. PIX en Brasil, Bizum en España); si no, PayPal.
  const firstXsollaKey = xsolla.methods[0]?.key;
  useEffect(() => {
    setPaymentMethod(mercadoPago ? "mercadopago" : firstXsollaKey ? XSOLLA_PREFIX + firstXsollaKey : "paypal");
  }, [region, mercadoPago, firstXsollaKey]);

  const availableMethods = [
    mercadoPago && "mercadopago",
    asaasAvailable && "asaas",
    PAYPAL_CLIENT_ID && "paypal",
    ...xsolla.methods.map((m) => XSOLLA_PREFIX + m.key),
  ].filter(Boolean);

  useEffect(() => {
    const el = paypalBoxRef.current;
    if (!el) {
      setPaypalFormOpen(false);
      return;
    }
    const observer = new ResizeObserver(([entry]) => setPaypalFormOpen(entry.contentRect.height > 220));
    observer.observe(el);
    return () => observer.disconnect();
  }, [paymentMethod]);

  // Qué paquetes y en qué moneda: Mercado Pago Argentina vende los de pesos; Colombia/México los de
  // USD convertidos a su moneda; PayPal los de USD o EUR (España) con el precio tal cual.
  const payingWithMercadoPago = paymentMethod === "mercadopago" && !!mercadoPago;
  const payingWithAsaas = paymentMethod === "asaas" && asaasAvailable;
  // Xsolla vende los paquetes en dólares; cobra en la moneda del país (COP, BRL, EUR o USD)
  // con el precio del artículo en esa moneda o convertido desde el de dólares.
  const payingWithXsolla = !!selectedXsolla;
  const catalogCurrency = payingWithXsolla ? "USD" : payingWithAsaas ? "BRL" : payingWithMercadoPago ? (mercadoPago.currency === "ARS" ? "ARS" : "USD") : paypalCurrency;
  const displayRate = payingWithMercadoPago && catalogCurrency === "USD" ? mercadoPago.rate : 1;
  const currency = payingWithXsolla ? "USD" : payingWithAsaas ? "BRL" : payingWithMercadoPago ? mercadoPago.currency : paypalCurrency;
  const symbol = payingWithXsolla ? "US$" : payingWithAsaas ? "R$" : payingWithMercadoPago ? mercadoPago.symbol : PAYPAL_SYMBOLS[paypalCurrency];
  const getDisplayPrice = (chip) => (chip.price * displayRate).toFixed(2);
  // Con centavos siempre 2 decimales ("0,10"); montos enteros sin decimales ("1.000").
  const formatPrice = (chip) => {
    const value = Number(getDisplayPrice(chip));
    const decimals = Number.isInteger(value) ? 0 : 2;
    return new Intl.NumberFormat("es-ES", { minimumFractionDigits: decimals, maximumFractionDigits: 2 }).format(value);
  };
  const formatChips = (amount) => new Intl.NumberFormat("es-ES").format(amount);

  // Con Xsolla: precio del paquete en la moneda local, tal como lo da el catálogo de Xsolla
  // (GET /xsolla/methods -> prices, por packageId). Si no hay (Xsolla no respondió o el artículo
  // solo tiene precio en dólares), se muestra en dólares como siempre.
  const xsollaLocalPrice = (chip) => (payingWithXsolla && chip ? xsolla.prices?.[chip.catalogId ?? chip.id] || null : null);
  const formatLocalAmount = (amount) => {
    const decimals = Number.isInteger(amount) ? 0 : 2;
    return new Intl.NumberFormat("es-ES", { minimumFractionDigits: decimals, maximumFractionDigits: 2 }).format(amount);
  };
  const LOCAL_SYMBOLS = { USD: "US$", EUR: "€", BRL: "R$" };
  // "COP $ 21.000", "R$ 25", "€ 4,60", o "US$ 5" (como antes) si no hay precio local.
  const priceLabel = (chip) => {
    const local = xsollaLocalPrice(chip);
    if (!local) return `${symbol} ${chip ? formatPrice(chip) : "0"}`;
    const localSymbol = LOCAL_SYMBOLS[local.currency] || `${local.currency} $`;
    return `${localSymbol} ${formatLocalAmount(local.amount)}`;
  };
  const displayCurrency = xsollaLocalPrice(selectedChip)?.currency || currency;

  // Oferta vigente (panel -> Ofertas) en la moneda de este jugador, si la tiene. Fichas y precio los
  // decide el backend a partir del packageId, igual que con los paquetes de siempre.
  const [currentOffer, setCurrentOffer] = useState(null);
  // Hasta saber si tiene oferta no se muestran los paquetes: con oferta express se ven con otros
  // valores, y no queremos que se vean un instante los de sin oferta.
  const [offerLoaded, setOfferLoaded] = useState(false);
  useEffect(() => {
    axios
      .get(`${API_URL}/chip-offers/current`)
      .then(({ data }) => setCurrentOffer(data?.offer ?? null))
      .catch(() => {})
      .finally(() => setOfferLoaded(true));
  }, [currentUser?.id]);

  // Link de oferta de un solo uso (/chips?oferta=CODIGO): se guarda por si primero tiene que iniciar
  // sesión, y con sesión se reclama. La primera cuenta que lo reclama se queda con la oferta.
  const offerLinkTriedRef = useRef(false);
  useEffect(() => {
    const fromUrl = searchParams.get("oferta");
    try {
      if (fromUrl) localStorage.setItem(OFFER_LINK_KEY, fromUrl);
    } catch {
      // sin storage: se usa el de la URL
    }
    let token = fromUrl;
    try {
      token = token || localStorage.getItem(OFFER_LINK_KEY);
    } catch {
      // sin storage
    }
    if (!token || !currentUser?.id || offerLinkTriedRef.current) return;
    offerLinkTriedRef.current = true;
    const forget = () => {
      try {
        localStorage.removeItem(OFFER_LINK_KEY);
      } catch {
        // sin storage
      }
    };
    axios
      .post(`${API_URL}/chip-offers/claim/${encodeURIComponent(token)}`)
      .then(({ data }) => {
        forget();
        if (!data?.offer) return;
        setCurrentOffer(data.offer);
        Swal.fire({
          icon: "success",
          title: `¡Tu oferta ${data.offer.multiplier}x1 está activa!`,
          text: "Elegí cualquier paquete y recibís las fichas multiplicadas. Vale para una sola compra.",
          confirmButtonText: "¡Genial!",
          confirmButtonColor: "#C9A84C",
          background: "#1a1a1a",
          color: "#fff",
        });
      })
      .catch((error) => {
        forget();
        Swal.fire({
          icon: "info",
          title: "Oferta no disponible",
          text: error?.response?.data?.message || "Este link de oferta ya no se puede usar.",
          confirmButtonColor: "#C9A84C",
          background: "#1a1a1a",
          color: "#fff",
        });
      });
  }, [currentUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Primera recarga gratis: si la cuenta la tiene, se avisa con un cartel al entrar y los paquetes que entran
  // se marcan GRATIS; al elegir uno, en vez de pagar se acredita directo.
  const [freeRecharge, setFreeRecharge] = useState(null);
  const freePopupShownRef = useRef(false);
  useEffect(() => {
    if (!currentUser?.id) {
      setFreeRecharge(null);
      return;
    }
    let cancelled = false;
    axios
      .get(`${API_URL}/payments/free-recharge`)
      .then(({ data }) => !cancelled && setFreeRecharge(data?.eligible ? data : null))
      .catch(() => !cancelled && setFreeRecharge(null));
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);
  useEffect(() => {
    if (!freeRecharge || freePopupShownRef.current) return;
    freePopupShownRef.current = true;
    Swal.fire({
      icon: "success",
      iconHtml: "🎁",
      title: FT.title,
      text: FT.popup,
      confirmButtonText: FT.popupOk,
      confirmButtonColor: "#16a34a",
      background: "#1a1a1a",
      color: "#fff",
    });
  }, [freeRecharge]);

  // Oferta express: cualquier paquete da sus fichas multiplicadas (el backend decide lo que se acredita).
  const offerMultiplier = currentOffer?.multiplier ?? 1;
  // Con Xsolla, solo los paquetes que se venden en el país (el backend también lo valida).
  const xsollaSells = (packageId) => !payingWithXsolla || !xsolla.packageIds || xsolla.packageIds.includes(packageId);
  // Algunos medios tienen un paquete mínimo (ej. Bizum rechaza el de 1 dólar): minUsd lo manda el backend.
  const meetsMethodMin = (price) => !payingWithXsolla || !(selectedXsolla?.minUsd > 0) || Number(price) >= selectedXsolla.minUsd;
  // Xsolla en Argentina acredita las fichas del paquete en pesos de Mercado Pago del mismo precio
  // (1 USD = 1.000 ARS), igual que el backend (xsollaCreditPackage en xsolla.service.ts).
  const xsollaArsEquivalent = (chip) => {
    if (!payingWithXsolla || xsolla.country !== "AR") return chip;
    const ars = CHIP_CATALOG.ARS.find((p) => p.price === chip.price * 1000);
    return ars ? { ...chip, chips: ars.chips, offerChips: ars.offerChips } : chip;
  };
  const visibleChipOptions = CHIP_CATALOG[catalogCurrency]
    .filter((chip) => !RETIRED_PACKAGE_IDS.has(chip.id) && xsollaSells(chip.id) && meetsMethodMin(chip.price))
    .map(xsollaArsEquivalent)
    .map((chip) => (offerMultiplier > 1 ? { ...chip, chips: chip.offerChips * offerMultiplier } : chip));
  // "Mejor valor": el paquete con mas bonus (mas fichas por cada peso o dolar).
  const bestValueId = visibleChipOptions.reduce((best, c) => (!best || promoPercentOf(c) > promoPercentOf(best) ? c : best), null)?.id;
  const offerItem = currentOffer?.items.find((item) => item.currency === catalogCurrency && !RETIRED_PACKAGE_IDS.has(item.packageId) && xsollaSells(item.packageId) && meetsMethodMin(item.price));
  const offerChip = offerItem ? { id: offerItem.packageId, currency: offerItem.currency, price: offerItem.price, chips: offerItem.chips } : null;
  // Paquete del catálogo que se acredita gratis por esta tarjeta (con Xsolla en Argentina, el de pesos del
  // mismo precio, igual que cuando se paga) y si entra en el tope de la recarga gratis.
  const freePackageOf = (chip) => {
    if (!freeRecharge || !chip) return null;
    let pkg = CHIP_CATALOG[catalogCurrency]?.find((p) => p.id === (chip.catalogId ?? chip.id));
    if (pkg && payingWithXsolla && xsolla.country === "AR") pkg = CHIP_CATALOG.ARS.find((p) => p.price === pkg.price * 1000) || pkg;
    const max = freeRecharge.maxPrice?.[pkg?.currency];
    return pkg && max != null && pkg.price <= max ? pkg : null;
  };
  const selectedFreePackage = freePackageOf(selectedChip);
  // Con la recarga gratis, arranca elegido el paquete gratis más grande (lo más tentador)
  const freeDefaultId = freeRecharge ? [...visibleChipOptions].reverse().find((c) => freePackageOf(c))?.id : null;
  useEffect(() => {
    if (!freeDefaultId) return;
    const chip = visibleChipOptions.find((c) => c.id === freeDefaultId);
    if (chip) setSelectedChip(chip);
  }, [freeDefaultId, catalogCurrency]); // eslint-disable-line react-hooks/exhaustive-deps
  const [claimingFree, setClaimingFree] = useState(false);
  const claimFreeRecharge = async () => {
    if (!selectedFreePackage || claimingFree) return;
    setClaimingFree(true);
    Swal.fire({ title: FT.loading, allowOutsideClick: false, background: "#1a1a1a", color: "#fff", didOpen: () => Swal.showLoading() });
    try {
      const { data } = await axios.post(`${API_URL}/payments/free-recharge`, { packageId: selectedFreePackage.id });
      setFreeRecharge(null);
      await Swal.fire({
        icon: "success",
        title: FT.okTitle,
        text: FT.okText(formatChips(data?.chips ?? selectedFreePackage.chips)),
        confirmButtonText: FT.okButton,
        confirmButtonColor: "#C9A84C",
        background: "#1a1a1a",
        color: "#fff",
      });
      window.location.reload();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: FT.errTitle,
        text: error?.response?.data?.message || FT.errText,
        confirmButtonColor: "#C9A84C",
        background: "#1a1a1a",
        color: "#fff",
      });
      // Si ya no la tiene (la usó en otra pestaña), deja de mostrarse
      if (error?.response?.status === 403) setFreeRecharge(null);
    } finally {
      setClaimingFree(false);
    }
  };

  useEffect(() => {
    if (offerChip) setSelectedChip(offerChip);
    else setSelectedChip(visibleChipOptions.find((chip) => chip.id === selectedChip?.id) ?? visibleChipOptions[0]);
  }, [catalogCurrency, paymentMethod, offerChip?.id, offerMultiplier, xsolla.packageIds, xsolla.country]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch real transaction history from backend
  useEffect(() => {
    const fetchHistory = async () => {
      if (activeTab === "history" && currentUser?.id) {
        setLoadingHistory(true);
        try {
          // Unified movement history: deposits + non-gameplay chip adjustments (already
          // sorted newest-first by the backend).
          const response = await axios.get(`${API_URL}/chips/history`);
          setPaymentHistory(response.data);
        } catch (error) {
        } finally {
          setLoadingHistory(false);
        }
      }
    };
    fetchHistory();
  }, [activeTab, currentUser, historyVersion]);

  const filteredHistory =
    historyTypeFilter === "all" ? paymentHistory : paymentHistory.filter((item) => item.type === historyTypeFilter);

  // Mercado Pago order checkout redirection
  const createOrder = async (method) => {
    if (!currentUser?.id) {
      Swal.fire({
        icon: "warning",
        title: "Sesión requerida",
        text: "Debes iniciar sesión para comprar fichas.",
        confirmButtonColor: "#C9A84C",
      });
      return;
    }

    if (!selectedChip) {
      Swal.fire({
        icon: "warning",
        title: "Paquete no seleccionado",
        text: "Por favor, selecciona un paquete de fichas primero.",
        confirmButtonColor: "#C9A84C",
      });
      return;
    }

    // Mercado Pago cobra siempre en la moneda real de la cuenta vendedora del país
    // (no hay una sola cuenta "multi-moneda") — por eso mandamos el país a una ruta
    // dedicada en vez del endpoint genérico, y el backend decide la moneda, no nosotros.
    if (!mercadoPago) {
      Swal.fire({
        icon: "warning",
        title: "Mercado Pago no disponible",
        text: `Mercado Pago no está disponible para ${regionConfig.label}. Probá con PayPal.`,
        confirmButtonColor: "#C9A84C",
      });
      return;
    }
    const mpCountry = mercadoPago.country;

    // Solo mandamos el paquete: fichas y precio los calcula el backend.
    const payload = {
      userId: currentUser.id,
      packageId: selectedChip.id,
    };

    try {
      Swal.fire({
        title: "Creando orden en Mercado Pago...",
        text: "Por favor espera mientras te redirigimos al portal seguro.",
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });
      const response = await axios.post(`${API_URL}/mepago/create-order/${mpCountry}`, payload);

      // Spec Requirement: redirect frontend user to initPoint
      if (response.data && response.data.initPoint) {
        window.location.href = response.data.initPoint;
      } else {
        throw new Error("No initPoint returned from backend");
      }
    } catch (error) {
      const backendMessage = error?.response?.data?.message;
      const isAccountNotReady = error?.response?.status === 400 && typeof backendMessage === "string" && backendMessage.includes("todavía no está configurada");

      Swal.fire({
        icon: isAccountNotReady ? "warning" : "error",
        title: isAccountNotReady ? "Mercado Pago no disponible" : "Error de Pasarela",
        text: isAccountNotReady
          ? `Mercado Pago todavía no está disponible para ${regionConfig.label}. Probá con PayPal mientras tanto.`
          : "Hubo un error al generar tu orden de pago. Inténtalo de nuevo.",
        confirmButtonColor: "#C9A84C",
      });
    }
  };

  // Asaas exige nombre y CPF de quien paga. Solo se ofrece en Brasil, por eso los textos van en
  // portugués. El CPF se manda a Asaas y no se guarda en nuestra base.
  const createAsaasOrder = async (billingType) => {
    if (!currentUser?.id) {
      Swal.fire({ icon: "warning", title: "Faça login", text: "Você precisa entrar na sua conta para comprar fichas.", confirmButtonColor: "#C9A84C" });
      return;
    }
    const { value: payer } = await Swal.fire({
      title: "Dados do pagador",
      html:
        '<input id="asaas-name" class="swal2-input" placeholder="Nome completo" maxlength="100" autocomplete="name">' +
        '<input id="asaas-cpf" class="swal2-input" placeholder="CPF" maxlength="14" inputmode="numeric">',
      confirmButtonText: "Continuar",
      confirmButtonColor: "#C9A84C",
      showCancelButton: true,
      cancelButtonText: "Cancelar",
      focusConfirm: false,
      preConfirm: () => {
        const name = document.getElementById("asaas-name").value.trim();
        const cpf = document.getElementById("asaas-cpf").value.replace(/\D/g, "");
        if (name.length < 3) return Swal.showValidationMessage("Informe seu nome completo.");
        if (cpf.length !== 11) return Swal.showValidationMessage("O CPF deve ter 11 dígitos.");
        return { name, cpf };
      },
    });
    if (!payer) return;

    try {
      Swal.fire({
        title: "Gerando seu pagamento...",
        text: "Aguarde enquanto levamos você à página segura do Asaas.",
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });
      const { data } = await axios.post(`${API_URL}/asaas/create-order`, {
        userId: currentUser.id,
        packageId: selectedChip.id,
        name: payer.name,
        cpf: payer.cpf,
        billingType,
      });
      if (!data?.invoiceUrl) throw new Error("No invoiceUrl returned from backend");
      window.location.href = data.invoiceUrl;
    } catch (error) {
      const invalidCpf = error?.response?.data?.message === "CPF inválido.";
      Swal.fire({
        icon: invalidCpf ? "warning" : "error",
        title: invalidCpf ? "CPF inválido" : "Erro no pagamento",
        text: invalidCpf ? "Confira o número do CPF e tente novamente." : "Não foi possível gerar seu pagamento. Tente novamente.",
        confirmButtonColor: "#C9A84C",
      });
    }
  };

  // Xsolla (en prueba, solo admins y mods): el backend crea el pago y devuelve la página de Xsolla.
  const createXsollaOrder = async () => {
    if (!selectedXsolla) return;
    const methodName = selectedXsolla.label;
    try {
      Swal.fire({
        title: "Generando tu pago...",
        text: `Te llevamos a la página segura de pago con ${methodName}.`,
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });
      const { data } = await axios.post(`${API_URL}/xsolla/create-order`, {
        packageId: selectedChip.catalogId ?? selectedChip.id,
        language: LOCALE,
        method: selectedXsolla.key,
        // Solo un admin puede elegir el país; a los demás el backend les usa el de su IP.
        ...(viewerIsAdmin ? { country: xsollaCountry } : {}),
      });
      if (!data?.url) throw new Error("Sin url de Xsolla");
      // Para cancelarlo si el jugador vuelve sin pagar (ver el efecto de "Vuelta desde Xsolla").
      if (data.payId) saveXsollaPending(data.payId);
      window.location.href = data.url;
    } catch (error) {
      const message = error?.response?.data?.message;
      Swal.fire({
        icon: "error",
        title: methodName,
        text: typeof message === "string" ? message : `No se pudo iniciar el pago con ${methodName}.`,
        confirmButtonColor: "#C9A84C",
      });
    }
  };

  // Vuelta desde Xsolla. Tres casos:
  // - Por return_url con estado exitoso (/chips?xsolla=1&status=done): "Pago enviado"; las fichas
  //   llegan cuando Xsolla confirma el pago (webhook).
  // - Por return_url con otro estado, o con el botón "atrás" del navegador (la página puede volver
  //   del bfcache con el modal "Generando tu pago..." todavía abierto, o recargarse): se cierra el
  //   modal, se cancela el pago pendiente (deja de verse en Movimientos) y se avisa "Pago cancelado".
  //   Si Xsolla igual llegara a cobrarlo, el backend lo acredita y vuelve a verse como aprobado.
  // - Sin pago en curso: nada (solo se cierra un modal que haya quedado abierto).
  // Espera a la sesión (al recargar, el token se recupera después del primer render) y revisa
  // una sola vez al cargar; después, cada vez que la página vuelve del bfcache.
  const xsollaReturnHandledRef = useRef(false);
  useEffect(() => {
    if (!currentUser?.id) return;
    const cancelXsollaPayment = async (pending) => {
      clearXsollaPending();
      Swal.close();
      if (pending?.payId) {
        try {
          await axios.post(`${API_URL}/xsolla/cancel/${encodeURIComponent(pending.payId)}`);
        } catch {
          /* si falla, el backend lo vence solo (Sin completar) */
        }
      }
      setHistoryVersion((v) => v + 1);
      Swal.fire({
        icon: "info",
        title: "Pago cancelado",
        text: "Volviste sin completar el pago. No se realizó ningún cobro.",
        confirmButtonColor: "#C9A84C",
      });
    };

    const handleXsollaReturn = (fromBackForwardCache) => {
      const params = new URLSearchParams(window.location.search);
      const pending = readXsollaPending();
      if (params.get("xsolla")) {
        const status = params.get("status");
        if (!status || XSOLLA_OK_STATUSES.includes(status)) {
          clearXsollaPending();
          Swal.fire({
            icon: "success",
            title: "Pago enviado",
            text: "Las fichas se acreditan apenas se confirma el pago. Si no las ves en un minuto, recargá la página.",
            confirmButtonColor: "#C9A84C",
          });
          return;
        }
        cancelXsollaPayment(pending);
        return;
      }
      if (pending) {
        cancelXsollaPayment(pending);
        return;
      }
      // Volvió del bfcache sin pago en curso: que no quede el modal de carga colgado.
      if (fromBackForwardCache && Swal.isLoading()) Swal.close();
    };

    if (!xsollaReturnHandledRef.current) {
      xsollaReturnHandledRef.current = true;
      handleXsollaReturn(false);
    }
    const onPageShow = (event) => {
      if (event.persisted) handleXsollaReturn(true);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [currentUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Helper formatting for platform name
  const formatPlatformName = (platform, method) => {
    if (!platform) return "Sistema";
    // Xsolla: "Xsolla · Nequi" (o "Xsolla (prueba) · Nequi").
    const xsollaName = formatXsollaPlatform(platform, method);
    if (xsollaName) return xsollaName;
    switch (platform.toLowerCase()) {
      case "paypal":
        return "PayPal Gateway";
      case "asaas":
        return "Asaas (BRL)";
      case "mepago":
        return "Mercado Pago (USD)";
      case "mepago_mx":
        return "Mercado Pago (MXN)";
      case "credit_card":
        return "Tarjeta de Crédito";
      default:
        return platform;
    }
  };

  // El SDK de PayPal solo lee sus opciones al montarse: el key lo recarga si cambia la
  // moneda (por ejemplo al elegir España en el selector de país).
  return (
    <PayPalScriptProvider
      key={paypalCurrency}
      options={{
        "client-id": PAYPAL_CLIENT_ID || "sb",
        currency: paypalCurrency,
      }}
    >
      <main className="flex-grow p-4 md:p-margin-desktop max-w-container-max mx-auto w-full select-none text-on-surface min-h-[85vh] pt-4 md:pt-5 relative">
        
        {/* Step 0: Authentication Shield Overlay if not logged in. Solo después de que terminó de
            restaurarse la sesión (auth.loading): al recargar, la sesión tarda un instante en volver
            y sin esto el cartel aparecía aunque el usuario sí estuviera logueado. */}
        {!auth.loading && !currentUser?.id && (
          <div className="absolute inset-0 z-50 bg-[#16130d]/80 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-8 text-center my-6">
            <div className="glass-card max-w-md w-full p-8 rounded-2xl border border-outline-variant/30 space-y-6 shadow-2xl relative">
              <span className="material-symbols-outlined text-[72px] text-primary animate-pulse" style={{ fontVariationSettings: "'FILL' 1" }}>
                lock
              </span>
              <h2 className="font-headline-md text-headline-md text-white font-bold">Sesión Requerida</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Debes iniciar sesión con tu cuenta para acceder a la billetera y depositar fichas de forma segura.
              </p>
              <button
                onClick={() => navigate("/")}
                className="w-full royal-gold-gradient py-4 rounded-xl text-[#0A0A0F] font-bold text-md uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all shadow-lg royal-gold-glow cursor-pointer border-0"
              >
                Ir al Lobby / Iniciar Sesión
              </button>
            </div>
          </div>
        )}

        {/* Page Header (compacto: la idea es que el depósito entero entre en una pantalla) */}
        <header className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br from-[#8b5cf6] to-[#06b6d4] shadow-[0_0_18px_rgba(139,92,246,0.55)] material-symbols-outlined text-[24px] text-white" style={{ fontVariationSettings: "'FILL' 1" }}>
              account_balance_wallet
            </span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ffe08f] via-[#f9a8d4] to-[#7dd3fc]">Billetera Royal</span>
          </h1>
          <p className="text-sm text-on-surface-variant">
            Administra tus fondos, adquiere fichas y gestiona tus transacciones seguras.
          </p>
          <button
            type="button"
            onClick={() => navigate("/rangos")}
            className="ml-auto self-center px-4 py-2 rounded-xl border-2 border-primary/60 text-primary font-bold text-sm flex items-center gap-2 hover:bg-primary/10 transition-colors cursor-pointer bg-transparent"
          >
            <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
            Sistema de Rangos
          </button>
        </header>

        {/* Interactive Workspace Panel */}
        <div className="relative rounded-2xl overflow-hidden mb-6 shadow-2xl border border-[#8b5cf6]/30 bg-[#0d0f1f]">
          <div className="pointer-events-none absolute -top-32 -left-24 w-96 h-96 rounded-full bg-[#8b5cf6]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -right-24 w-96 h-96 rounded-full bg-[#06b6d4]/20 blur-3xl" />
          <div className="pointer-events-none absolute top-1/3 left-1/2 w-80 h-80 rounded-full bg-[#ec4899]/10 blur-3xl" />

          {/* Navigation Tabs */}
          <div className="relative flex border-b border-[#8b5cf6]/25 bg-[#0a0b18]/80">
            <button
              onClick={() => setActiveTab("deposit")}
              className={`flex-1 py-2.5 text-sm transition-all border-b-2 font-bold ${
                activeTab === "deposit"
                  ? "text-white border-[#a78bfa] bg-gradient-to-r from-[#8b5cf6]/30 to-[#3b82f6]/25"
                  : "text-on-surface-variant hover:text-on-surface border-transparent"
              }`}
            >
              Depositar Fondos
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`flex-1 py-2.5 text-sm transition-all border-b-2 font-bold ${
                activeTab === "history"
                  ? "text-white border-[#a78bfa] bg-gradient-to-r from-[#8b5cf6]/30 to-[#3b82f6]/25"
                  : "text-on-surface-variant hover:text-on-surface border-transparent"
              }`}
            >
              Historial de Transacciones
            </button>
          </div>

          <div className="relative p-4 md:p-6">

            {/* VIEW 1: DEPOSIT & CHECKOUT — tres franjas: opciones, paquetes en una fila, cobro */}
            {activeTab === "deposit" && regionLoading && (
              <div className="flex justify-center py-16">
                <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
              </div>
            )}
            {activeTab === "deposit" && !regionLoading && (
              <div className="space-y-5 text-left">

                {/* Franja 1: paquetes, todos en una fila en pantallas grandes (arriba de todo) */}
                <div>
                  <label className="text-xs font-bold text-[#f9a8d4] mb-2 block uppercase tracking-wider">
                    <StepBadge n={1} color="#ec4899" />Selecciona un Paquete de Fichas
                  </label>
                  {freeRecharge && (
                    <div className="w-full mb-4 rounded-xl border-2 border-[#4ade80] bg-gradient-to-r from-[#16a34a]/35 via-[#15803d]/25 to-[#065f46]/30 p-3 flex items-center gap-3 text-left shadow-[0_0_22px_rgba(74,222,128,0.35)]">
                      <span className="text-4xl shrink-0" aria-hidden="true">🎁</span>
                      <span className="min-w-0">
                        <span className="block text-lg text-white font-black">{FT.title}</span>
                        <span className="block text-sm text-[#bbf7d0] font-bold">{FT.banner}</span>
                      </span>
                    </div>
                  )}
                  {offerMultiplier > 1 && (
                    <div className="w-full mb-4 rounded-xl border-2 border-[#f472b6] bg-gradient-to-r from-[#ec4899]/30 via-[#8b5cf6]/25 to-[#06b6d4]/20 p-3 flex items-center gap-3 text-left shadow-[0_0_20px_rgba(236,72,153,0.3)]">
                      <img src={currentOffer.imageUrl} alt="" className="w-28 h-16 object-cover rounded-lg shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-white font-bold truncate">{currentOffer.title}</span>
                        <span className="block text-sm text-[#fbcfe8] font-bold">Todos los paquetes dan x{offerMultiplier} fichas</span>
                      </span>
                    </div>
                  )}
                  {offerChip && (
                    <button
                      type="button"
                      onClick={() => setSelectedChip(offerChip)}
                      aria-pressed={selectedChip?.id === offerChip.id}
                      className={`w-full mb-3 flex items-center gap-4 p-3 rounded-xl border-2 text-left cursor-pointer transition-all ${
                        selectedChip?.id === offerChip.id
                          ? "border-primary bg-primary/15 shadow-[0_0_22px_rgba(230,195,100,0.55)]"
                          : "border-outline-variant/30 hover:border-primary/50"
                      }`}
                    >
                      <img src={currentOffer.imageUrl} alt="" className="w-28 h-16 object-cover rounded-lg shrink-0" />
                      <span className="flex-1 min-w-0">
                        <span className="block text-xs font-bold text-primary uppercase tracking-wider">Oferta</span>
                        <span className="block text-white font-bold truncate">{currentOffer.title}</span>
                        <span className="block text-sm text-on-surface-variant">
                          {formatChips(offerChip.chips)} fichas por {priceLabel(offerChip)}
                        </span>
                      </span>
                    </button>
                  )}
                  <div
                    className={`grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-[repeat(var(--pkg-cols),minmax(0,1fr))] gap-3 pt-3 transition-opacity ${offerLoaded ? "opacity-100" : "opacity-0 pointer-events-none"}`}
                    style={{ "--pkg-cols": visibleChipOptions.length }}
                  >
                    {visibleChipOptions.map((chip) => {
                      const isSelected = selectedChip?.id === chip.id;
                      const baseChips = baseChipsOf(chip);
                      const image = IMAGE_BY_BASE_CHIPS[baseChips];
                      const bestValue = chip.id === bestValueId;
                      const freePkg = freePackageOf(chip);
                      const chipsText = formatChips(freePkg ? freePkg.chips : chip.chips);
                      return (
                        <div
                          key={chip.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedChip(chip)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedChip(chip);
                            }
                          }}
                          aria-pressed={isSelected}
                          className={`group relative flex flex-col cursor-pointer select-none rounded-2xl p-[2px] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                            isSelected
                              ? "bg-gradient-to-b from-[#ffe08f] via-[#e6c364] to-[#8a6a1c] shadow-[0_0_28px_rgba(230,195,100,0.55)] -translate-y-1"
                              : "bg-gradient-to-b from-[#e6c364]/40 via-[#e6c364]/10 to-[#e6c364]/30 hover:from-[#e6c364]/80 hover:to-[#e6c364]/60 hover:-translate-y-1 hover:shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
                          }`}
                        >
                          {freePkg ? (
                            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap rounded-full bg-gradient-to-r from-[#16a34a] to-[#4ade80] px-2.5 py-0.5 text-[0.5625rem] font-black uppercase tracking-wider text-white shadow-[0_2px_8px_rgba(74,222,128,0.6)]">
                              🎁 {FT.badge}
                            </span>
                          ) : bestValue && (
                            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap rounded-full bg-gradient-to-r from-[#ff5f6d] to-[#ffc371] px-2.5 py-0.5 text-[0.5625rem] font-black uppercase tracking-wider text-white shadow-[0_2px_8px_rgba(255,95,109,0.6)]">
                              Mejor valor
                            </span>
                          )}
                          <div className="relative flex flex-col h-full rounded-[14px] overflow-hidden bg-gradient-to-b from-[#1d1a2b] to-[#0d0c14]">
                            {/* Imagen con el bonus en la esquina */}
                            <div className="relative overflow-hidden">
                              <EditableImage
                                contentKey={`chips.packageImage.${baseChips}`}
                                fallbackSrc={image}
                                alt={`${formatChips(baseChips)} fichas`}
                                className="w-full aspect-square object-cover group-hover:scale-110 transition-transform duration-500"
                                recommendedSize={`cuadrada, 1000×1000px aprox., con el número ${formatChips(baseChips)}`}
                                allowLink={false}
                                placeholder={
                                  <div className="w-full h-full bg-gradient-to-b from-surface-container-high to-surface-container-lowest flex items-start justify-center pt-3">
                                    <span className="text-white font-black text-sm [text-shadow:0_2px_4px_rgba(0,0,0,0.9)] whitespace-nowrap">
                                      {formatChips(baseChips)}
                                    </span>
                                  </div>
                                }
                              />
                              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#1d1a2b] to-transparent" />
                              {isSelected && (
                                <span className="absolute top-1.5 right-1.5 z-10 bg-primary rounded-full w-6 h-6 flex items-center justify-center shadow-md ring-2 ring-[#0A0A0F]">
                                  <span className="material-symbols-outlined text-[14px] text-[#0A0A0F] font-bold">check</span>
                                </span>
                              )}
                            </div>
                            {/* Franja roja con el bonus, justo entre la imagen y la parte de "Recibís" */}
                            <div className="relative z-10 -mt-2.5 flex items-center justify-center gap-1.5 py-1 bg-gradient-to-r from-[#b8002a] via-[#ff1f4b] to-[#b8002a] text-white leading-none shadow-[0_0_12px_rgba(255,45,85,0.6)] border-y border-[#ffb3c1]/60 whitespace-nowrap">
                              <span className="text-sm sm:text-base font-black tracking-tight [text-shadow:0_1px_2px_rgba(0,0,0,0.5)]">+{promoPercentOf(chip)}%</span>
                              <span className="text-[0.5625rem] font-black uppercase tracking-[0.15em] text-[#ffe3e8]">extra</span>
                            </div>
                            {/* Lo que recibe (y tachado, lo que daria sin bonus) */}
                            <div className="flex-1 flex flex-col items-center justify-center px-1 pt-1.5 pb-2 leading-tight">
                              <span className="text-[0.625rem] uppercase tracking-[0.12em] text-[#f5d980] font-black">Recibís</span>
                              <span className={`font-black text-transparent bg-clip-text bg-gradient-to-b from-[#fffbe6] via-[#ffe08f] to-[#e6b84c] whitespace-nowrap [filter:drop-shadow(0_0_6px_rgba(247,205,79,0.55))] ${chipsText.length > 13 ? "text-sm" : chipsText.length > 10 ? "text-base" : "text-lg"}`}>
                                {chipsText}
                              </span>
                              <span className="text-[0.5625rem] text-on-surface-variant line-through decoration-[#ff3d5a]/80 whitespace-nowrap">
                                {formatChips(baseChips)}
                              </span>
                            </div>
                            {/* Precio */}
                            <div className={`mx-1.5 mb-1.5 rounded-lg py-1.5 text-center transition-colors ${
                              isSelected
                                ? "bg-gradient-to-b from-[#ffe08f] to-[#c9a84c] text-[#1a1206]"
                                : "bg-white/5 text-white border border-[#e6c364]/30 group-hover:bg-[#e6c364]/15"
                            }`}>
                              {freePkg ? (
                                <span className="text-sm font-black whitespace-nowrap">
                                  <span className="line-through opacity-60 mr-1 text-xs">{priceLabel(chip)}</span>
                                  <span className={isSelected ? "text-[#14532d]" : "text-[#4ade80]"}>{FT.free}</span>
                                </span>
                              ) : (
                                <span className="text-sm font-black whitespace-nowrap">{priceLabel(chip)}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Franja 2: país, medio de pago, balance y rango (debajo de los paquetes, a pedido) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">

                  {/* Step 1: Payment country (primero: los precios de los paquetes dependen de él) */}
                  <div className="lg:col-span-5 rounded-2xl border border-[#22d3ee]/35 bg-gradient-to-br from-[#06b6d4]/15 to-[#0a0b18]/60 p-3">
                    <label className="text-xs font-bold text-[#67e8f9] mb-2 block uppercase tracking-wider">
                      <StepBadge n={2} color="#06b6d4" />{viewerIsAdmin ? "País desde el que pagás" : "Tu país"}
                    </label>
                    {!viewerIsAdmin && (
                      <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl border-2 border-[#22d3ee] bg-[#06b6d4]/15">
                        <span className="material-symbols-outlined text-[#67e8f9]">public</span>
                        <span className="min-w-0">
                          <span className="block text-sm font-bold text-white">{regionConfig.label}</span>
                          <span className="block text-[0.6875rem] text-on-surface-variant">
                            Opciones de compra disponibles según desde dónde te conectás.
                          </span>
                        </span>
                      </div>
                    )}
                    {viewerIsAdmin && (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {REGION_ORDER.map((key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setChosenRegion(key)}
                          aria-pressed={region === key}
                          className={`px-2 py-2.5 rounded-xl text-xs font-bold border-2 transition-all cursor-pointer ${
                            region === key
                              ? "bg-gradient-to-b from-[#67e8f9] to-[#0891b2] border-[#a5f3fc] text-[#04232a] shadow-[0_0_14px_rgba(34,211,238,0.6)]"
                              : "bg-[#0a0b18]/60 border-[#22d3ee]/25 text-on-surface-variant hover:border-[#22d3ee]/70 hover:text-white"
                          }`}
                        >
                          {PAYMENT_REGIONS[key].label}
                        </button>
                      ))}
                    </div>
                    )}
                    {viewerIsAdmin && detectedRegion && (
                      <p className="mt-1.5 text-[0.6875rem] text-on-surface-variant">
                        Tu conexión: {PAYMENT_REGIONS[detectedRegion].label}. Como admin podés elegir otro país para probar; los jugadores solo ven el suyo.
                      </p>
                    )}
                  </div>

                  {/* Step 2: Payment method (antes de los paquetes: define la moneda de los precios) */}
                  <div className="lg:col-span-4 rounded-2xl border border-[#a78bfa]/35 bg-gradient-to-br from-[#8b5cf6]/18 to-[#0a0b18]/60 p-3">
                    <label className="text-xs font-bold text-[#c4b5fd] mb-2 block uppercase tracking-wider">
                      <StepBadge n={3} color="#8b5cf6" />Medio de Pago
                    </label>
                    {availableMethods.length === 0 && (
                      <p className="text-xs text-on-surface-variant">
                        Todavía no hay medios de pago disponibles para {regionConfig.label}.
                      </p>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      {mercadoPago && (
                        <button
                          type="button"
                          onClick={() => setPaymentMethod("mercadopago")}
                          aria-pressed={paymentMethod === "mercadopago"}
                          className={`glass-card relative px-2.5 py-2 rounded-xl flex items-center gap-2 text-left border-2 transition-all cursor-pointer ${
                            paymentMethod === "mercadopago"
                              ? "border-[#a78bfa] bg-[#8b5cf6]/25 shadow-[0_0_14px_rgba(139,92,246,0.55)]"
                              : "border-[#a78bfa]/25 opacity-75 hover:opacity-100 hover:border-[#a78bfa]/70"
                          }`}
                        >
                          {paymentMethod === "mercadopago" && <SelectedMark />}
                          <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center flex-shrink-0">
                            <MercadoPagoLogo className="w-5 h-5" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-bold text-white">Mercado Pago</span>
                            <span className="block text-[0.625rem] text-on-surface-variant">Pagás en {mercadoPago.currency}</span>
                          </span>
                        </button>
                      )}
                      {asaasAvailable && (
                        <button
                          type="button"
                          onClick={() => setPaymentMethod("asaas")}
                          aria-pressed={paymentMethod === "asaas"}
                          className={`glass-card relative px-2.5 py-2 rounded-xl flex items-center gap-2 text-left border-2 transition-all cursor-pointer ${
                            paymentMethod === "asaas"
                              ? "border-[#a78bfa] bg-[#8b5cf6]/25 shadow-[0_0_14px_rgba(139,92,246,0.55)]"
                              : "border-[#a78bfa]/25 opacity-75 hover:opacity-100 hover:border-[#a78bfa]/70"
                          }`}
                        >
                          {paymentMethod === "asaas" && <SelectedMark />}
                          <span className="w-8 h-8 rounded-full bg-[#32BCAD] flex items-center justify-center flex-shrink-0">
                            <span className="material-symbols-outlined text-[18px] text-white">qr_code_2</span>
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-bold text-white">Pix ou cartão</span>
                            <span className="block text-[0.625rem] text-on-surface-variant">Pague em reais (R$)</span>
                          </span>
                        </button>
                      )}
                      {PAYPAL_CLIENT_ID && (
                        <button
                          type="button"
                          onClick={() => setPaymentMethod("paypal")}
                          aria-pressed={paymentMethod === "paypal"}
                          className={`glass-card relative px-2.5 py-2 rounded-xl flex items-center gap-2 text-left border-2 transition-all cursor-pointer ${
                            paymentMethod === "paypal"
                              ? "border-[#a78bfa] bg-[#8b5cf6]/25 shadow-[0_0_14px_rgba(139,92,246,0.55)]"
                              : "border-[#a78bfa]/25 opacity-75 hover:opacity-100 hover:border-[#a78bfa]/70"
                          }`}
                        >
                          {paymentMethod === "paypal" && <SelectedMark />}
                          <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center flex-shrink-0">
                            <PayPalLogo className="w-4 h-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-bold text-white">PayPal</span>
                            <span className="block text-[0.625rem] text-on-surface-variant">Pagás en {paypalCurrency} · cuenta o tarjeta</span>
                          </span>
                        </button>
                      )}
                      {xsolla.methods.map((m) => {
                        const value = XSOLLA_PREFIX + m.key;
                        return (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setPaymentMethod(value)}
                            aria-pressed={paymentMethod === value}
                            title={m.label}
                            className={`glass-card relative px-2.5 py-2 rounded-xl flex items-center gap-2 text-left border-2 transition-all cursor-pointer ${
                              paymentMethod === value
                                ? "border-[#a78bfa] bg-[#8b5cf6]/25 shadow-[0_0_14px_rgba(139,92,246,0.55)]"
                                : "border-[#a78bfa]/25 opacity-75 hover:opacity-100 hover:border-[#a78bfa]/70"
                            }`}
                          >
                            {paymentMethod === value && <SelectedMark />}
                            <XsollaMethodIcon methodKey={m.key} />
                            <span className="min-w-0">
                              <span className="block text-xs font-bold text-white">{m.label}</span>
                              <span className="block text-[0.625rem] text-on-surface-variant">Pagás en {xsollaCurrencyText(m.currency)}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Balance y rango */}
                  <div className="lg:col-span-3 rounded-2xl border border-[#34d399]/30 bg-gradient-to-br from-[#10b981]/12 to-[#0a0b18]/60 p-3">
                    <p className="text-xs font-bold text-[#6ee7b7] mb-2 uppercase tracking-wider">Tu cuenta</p>
                    <div className="grid grid-cols-2 gap-2">
                    <div className="px-3 py-2 rounded-xl border border-[#34d399]/30 bg-gradient-to-br from-[#10b981]/25 to-[#064e3b]/30">
                      <p className="text-[0.625rem] text-[#a7f3d0] uppercase tracking-wider font-bold">Mi Balance</p>
                      <p className="text-sm font-bold text-white leading-tight break-all">
                        {new Intl.NumberFormat('es-ES').format(currentUser?.chips || 0)}
                      </p>
                      <p className="text-[0.625rem] text-green-400">Disponible para jugar</p>
                    </div>
                    <div className="px-3 py-2 rounded-xl border border-[#60a5fa]/30 bg-gradient-to-br from-[#3b82f6]/25 to-[#1e3a8a]/30">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-[0.625rem] text-on-surface-variant uppercase tracking-wider font-bold">Rango</p>
                        <RankBadge tier={rankStatus?.rank || currentUser?.rank} size="sm" />
                      </div>
                      {nextRank ? (
                        <>
                          <div className="bg-surface-container-lowest border border-outline-variant/10 rounded-full h-1.5 w-full overflow-hidden mt-2">
                            <div className="royal-gold-gradient h-full rounded-full" style={{ width: `${rankProgressPercentage}%` }}></div>
                          </div>
                          <p className="mt-1 text-[0.625rem] text-on-surface-variant">{rankProgressPercentage}% hacia {nextRank.label}</p>
                        </>
                      ) : (
                        <p className="mt-2 text-[0.625rem] text-primary">Rango máximo alcanzado</p>
                      )}
                      <button
                        type="button"
                        onClick={() => navigate("/rangos")}
                        className="mt-1 text-[0.625rem] font-bold text-primary underline cursor-pointer bg-transparent border-0 p-0"
                      >
                        {rankBonusPercent > 0 ? `+${rankBonusPercent}% fichas por tu rango` : "¿Cómo subo de rango?"}
                      </button>
                    </div>
                    </div>
                  </div>
                </div>

                {/* Franja 3: resumen y cobro */}
                <div className="relative overflow-hidden rounded-2xl border border-[#818cf8]/40 bg-gradient-to-r from-[#1e1b4b] via-[#151735] to-[#0c4a6e]/60 p-4 flex flex-col lg:flex-row lg:items-center gap-4 shadow-[0_0_30px_rgba(99,102,241,0.25)]">
                  <div className="flex-1 min-w-0 flex flex-wrap items-end gap-x-8 gap-y-2">
                    <div>
                      <p className="text-[0.625rem] text-on-surface-variant uppercase tracking-wider font-bold">Paquete</p>
                      <p className="text-lg text-white font-black">{selectedChip && offerLoaded ? formatChips(selectedFreePackage ? selectedFreePackage.chips : selectedChip.chips) : "—"} <span className="text-sm font-bold text-on-surface-variant">fichas</span></p>
                    </div>
                    {rankBonusPercent > 0 && selectedChip && offerLoaded && !selectedFreePackage && (
                      <div>
                        <p className="text-[0.625rem] text-on-surface-variant uppercase tracking-wider font-bold">
                          Bono {RANK_META[rankStatus?.rank]?.label || "de rango"} +{rankBonusPercent}%
                        </p>
                        <p className="text-sm text-green-400 font-bold">
                          Recibís {formatChips(withRankBonus(selectedChip.chips))} fichas
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-[0.625rem] text-on-surface-variant uppercase tracking-wider font-bold">Moneda</p>
                      <p className="text-sm text-[#7dd3fc] font-bold">{displayCurrency}</p>
                    </div>
                    <div>
                      <p className="text-[0.625rem] text-on-surface-variant uppercase tracking-wider font-bold">Total a pagar</p>
                      {selectedFreePackage ? (
                        <p className="text-4xl font-black leading-none text-[#4ade80] [text-shadow:0_0_14px_rgba(74,222,128,0.6)]">
                          {FT.free} <span className="text-base text-on-surface-variant line-through align-middle">{priceLabel(selectedChip)}</span>
                        </p>
                      ) : (
                        <p className="text-4xl font-black leading-none text-transparent bg-clip-text bg-gradient-to-b from-[#fff3c4] to-[#e6c364]">
                          {priceLabel(selectedChip)}
                        </p>
                      )}
                    </div>
                    {selectedFreePackage && (
                      <p className="basis-full text-[0.6875rem] text-[#bbf7d0] font-bold leading-snug">{FT.note}</p>
                    )}
                    {availableMethods.includes(paymentMethod) && !selectedFreePackage && (
                      <p className="basis-full text-[0.6875rem] text-on-surface-variant leading-snug">
                        {paymentMethod === "asaas" && asaasAvailable && "Levamos você à página segura do Asaas para pagar em reais com Pix ou cartão. As fichas são creditadas assim que o pagamento é confirmado."}
                        {paymentMethod === "paypal" && `Pagás con PayPal en ${paypalCurrency}. Las fichas se acreditan apenas se confirma el pago.`}
                        {payingWithXsolla &&
                          `${selectedXsolla.label}: te llevamos a la página segura para pagar en ${xsollaCurrencyText(selectedXsolla.currency)}` +
                            (selectedXsolla.currency === XSOLLA_LOCAL_CURRENCY
                              ? "; el precio en dólares se cobra en tu moneda al cambio de Xsolla"
                              : `; el precio en dólares se cobra en ${selectedXsolla.currency} al cambio de Xsolla`) +
                            ". Las fichas se acreditan apenas se confirma el pago."}
                        {paymentMethod === "mercadopago" && mercadoPago && `Te llevamos a Mercado Pago para pagar en ${mercadoPago.currency} de forma segura. Las fichas se acreditan apenas se aprueba el pago.`}
                      </p>
                    )}
                  </div>

                  <div className="w-full lg:w-[380px] flex-shrink-0">
                      {/* PRIMERA RECARGA GRATIS: sin pasarela ni datos */}
                      {selectedFreePackage && (
                        <button
                          type="button"
                          onClick={claimFreeRecharge}
                          disabled={claimingFree}
                          className="w-full bg-gradient-to-b from-[#22c55e] to-[#15803d] hover:brightness-110 disabled:opacity-60 py-4 rounded-xl text-white font-black text-lg active:scale-[0.98] transition-all shadow-[0_0_24px_rgba(74,222,128,0.5)] flex items-center justify-center gap-2 cursor-pointer border-0"
                        >
                          <span aria-hidden="true">🎁</span>
                          {FT.button}
                        </button>
                      )}
                      {!selectedFreePackage && (<>
                      {/* PAYPAL ACTIVE RENDER */}
                      {paymentMethod === "paypal" && PAYPAL_CLIENT_ID && (
                        // Fondo blanco solo con el formulario de tarjeta abierto (ver paypalFormOpen).
                        <div
                          ref={paypalBoxRef}
                          className={`w-full rounded-xl transition-colors ${paypalFormOpen ? "bg-white p-3 shadow-inner" : ""}`}
                        >
                          <PayPalButtons
                            style={{ layout: "vertical", shape: "pill", label: "pay" }}
                            createOrder={async (data, actions) => {
                              // Mandamos el paquete y la moneda del país elegido: el backend cobra el
                              // precio de su catálogo en esa moneda (EUR para España, USD para el resto).
                              try {
                                const response = await axios.post(`${API_URL}/paypal/create-order`, {
                                  userId: currentUser?.id,
                                  packageId: selectedChip.id,
                                  currency: paypalCurrency,
                                });
                                return response.data.orderId; // Return orderId to PayPal SDK
                              } catch (err) {
                                Swal.fire({
                                  icon: "error",
                                  title: "Error de PayPal",
                                  text: "No se pudo iniciar el pago en los servidores de PayPal.",
                                  confirmButtonColor: "#C9A84C",
                                });
                                throw err;
                              }
                            }}
                            onApprove={async (data, actions) => {
                              // Spec Requirement: Call /capture-paypal-order to close sale and credit chips

                              Swal.fire({
                                title: "Capturando Pago...",
                                text: "Confirmando tu depósito con los servidores de PayPal.",
                                allowOutsideClick: false,
                                didOpen: () => {
                                  Swal.showLoading();
                                }
                              });

                              try {
                                const response = await axios.post(`${API_URL}/capture-paypal-order`, {
                                  orderId: data.orderID,
                                  userId: currentUser?.id,
                                  packageId: selectedChip.id,
                                });

                                Swal.fire({
                                  icon: "success",
                                  title: "¡Depósito Exitoso!",
                                  text: `¡Pago completado! Se han acreditado ${formatChips(withRankBonus(selectedChip.chips))} fichas en tu cuenta.`,
                                  confirmButtonColor: "#C9A84C",
                                }).then(() => {
                                  // Refresh browser state or redirect
                                  window.location.reload();
                                });
                              } catch (err) {
                                Swal.fire({
                                  icon: "error",
                                  title: "Error de Captura",
                                  text: "No se pudo completar la captura del pago. Por favor contacta al soporte técnico.",
                                  confirmButtonColor: "#C9A84C",
                                });
                              }
                            }}
                            onError={(err) => {
                              Swal.fire({
                                icon: "error",
                                  title: "Transacción Fallida",
                                  text: "Hubo un error con la pasarela de PayPal.",
                                  confirmButtonColor: "#C9A84C",
                              });
                            }}
                            onCancel={() => {
                              Swal.fire({
                                icon: "info",
                                title: "Pago cancelado",
                                text: "Cancelaste el pago en PayPal. No se realizó ningún cargo.",
                                confirmButtonColor: "#C9A84C",
                              });
                            }}
                          />
                        </div>
                      )}

                      {/* ASAAS ACTIVE RENDER */}
                      {paymentMethod === "asaas" && asaasAvailable && (
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() => createAsaasOrder("PIX")}
                            className="w-full bg-[#32BCAD] hover:bg-[#2AA396] py-3.5 rounded-xl text-white font-bold text-base active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                          >
                            <span className="material-symbols-outlined">qr_code_2</span>
                            Pagar com Pix
                          </button>
                          <button
                            type="button"
                            onClick={() => createAsaasOrder("CREDIT_CARD")}
                            className="w-full bg-surface-container border-2 border-primary hover:bg-primary/20 py-3.5 rounded-xl text-white font-bold text-base active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                          >
                            <span className="material-symbols-outlined">credit_card</span>
                            Pagar com cartão (em reais)
                          </button>
                        </div>
                      )}

                      {/* XSOLLA ACTIVE RENDER (en prueba, solo admins y mods) */}
                      {payingWithXsolla && (
                        <button
                          type="button"
                          onClick={createXsollaOrder}
                          style={{ background: XSOLLA_METHOD_VISUALS[selectedXsolla.key]?.color || "#475569" }}
                          className="w-full hover:brightness-110 py-3.5 rounded-xl text-white font-bold text-base active:scale-[0.98] transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer border-0"
                        >
                          <span className="material-symbols-outlined">lock</span>
                          Pagar con {selectedXsolla.label}
                        </button>
                      )}

                      {/* MERCADO PAGO ACTIVE RENDER */}
                      {paymentMethod === "mercadopago" && mercadoPago && (
                        <button
                          type="button"
                          onClick={createOrder}
                          className="w-full bg-[#009EE3] hover:bg-[#0089C7] py-3.5 rounded-xl text-white font-bold text-base active:scale-[0.98] transition-all shadow-lg flex items-center justify-center gap-3 cursor-pointer border-0"
                        >
                          <MercadoPagoLogo className="w-8 h-8" color="#FFFFFF" />
                          Pagar con Mercado Pago
                        </button>
                      )}
                      </>)}
                  </div>
                </div>

              </div>
            )}

            {/* VIEW 2: TRANSACTION LOGS */}
            {activeTab === "history" && (
              <div className="space-y-6">
                
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 text-left">
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-white mb-1">Registro de Auditoría Financiera</h3>
                    <p className="text-body-sm text-on-surface-variant">Tus últimos depósitos y movimientos de fichas en Royal Juegos.</p>
                  </div>
                  <div className="sm:w-56">
                    <select
                      value={historyTypeFilter}
                      onChange={(e) => setHistoryTypeFilter(e.target.value)}
                      className="w-full bg-surface-container-high border border-outline-variant/30 rounded-xl px-4 py-2.5 text-body-sm focus:border-primary outline-none appearance-none text-on-surface"
                    >
                      <option value="all">Todos los movimientos</option>
                      {Object.entries(HISTORY_TYPE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="glass-card rounded-2xl overflow-hidden border border-outline-variant/10">
                  <div className="overflow-x-auto no-scrollbar">
                    {loadingHistory ? (
                      <div className="flex flex-col items-center justify-center p-12 gap-3 bg-[#12121A]">
                        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-sm text-on-surface-variant">Cargando transacciones reales...</span>
                      </div>
                    ) : filteredHistory.length > 0 ? (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-surface-variant/20 border-b border-outline-variant/10">
                            <th className="px-6 py-4 font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">Fecha / Hora</th>
                            <th className="px-6 py-4 font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">Tipo</th>
                            <th className="px-6 py-4 font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider">Método</th>
                            <th className="px-6 py-4 font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider text-right">Monto</th>
                            <th className="px-6 py-4 font-label-lg text-label-lg text-on-surface-variant uppercase tracking-wider text-center">Estado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-variant/10 text-sm">
                          {filteredHistory.map((item) => {
                            // Fallback al final a propósito: ChipsService.getHistory puede devolver tipos que
                            // no estén listados acá todavía (nuevos `source` de ChipsAward) - sin esto, un tipo
                            // no contemplado tira "Cannot read properties of undefined (reading 'color')" y
                            // rompe toda la tabla en vez de solo esa fila.
                            const typeMeta = {
                              deposit: { icon: "south_west", color: "text-green-400" },
                              welcome: { icon: "redeem", color: "text-primary" },
                              admin_adjustment: {
                                icon: item.chips >= 0 ? "add_circle" : "remove_circle",
                                color: item.chips >= 0 ? "text-green-400" : "text-error",
                              },
                              referral: { icon: "diversity_3", color: "text-primary" },
                              promo: { icon: "campaign", color: "text-primary" },
                              prize: { icon: "emoji_events", color: "text-primary" },
                              gift_sent: { icon: "card_giftcard", color: "text-error" },
                              gift_received: { icon: "card_giftcard", color: "text-green-400" },
                              mission: { icon: "flag", color: "text-primary" },
                              event: { icon: "ac_unit", color: "text-primary" },
                            }[item.type] || {
                              icon: item.chips >= 0 ? "add_circle" : "remove_circle",
                              color: item.chips >= 0 ? "text-green-400" : "text-error",
                            };
                            const typeLabel = HISTORY_TYPE_LABELS[item.type] || "Movimiento";

                            const statusMeta = {
                              approved: { label: "Completado", className: "bg-green-500/10 text-green-400" },
                              pending: { label: "Pendiente", className: "bg-amber-500/10 text-amber-400" },
                              rejected: { label: "Rechazado", className: "bg-error/10 text-error" },
                              cancelled: { label: "Cancelado", className: "bg-gray-500/10 text-gray-400" },
                              refunded: { label: "Reembolsado", className: "bg-gray-500/10 text-gray-400" },
                              expired: { label: "Sin completar", className: "bg-gray-500/10 text-gray-400" },
                            }[item.status] || { label: item.status, className: "bg-gray-500/10 text-gray-400" };

                            return (
                              <tr key={item.id} className="hover:bg-surface-variant/10 transition-colors">
                                <td className="px-6 py-4 text-on-surface">
                                  {new Date(item.date).toLocaleString('es-ES', {
                                    day: '2-digit', month: 'short', year: 'numeric',
                                    hour: '2-digit', minute: '2-digit'
                                  })}
                                </td>
                                <td className="px-6 py-4">
                                  <div className={`flex items-center gap-2 ${typeMeta.color}`}>
                                    <span className="material-symbols-outlined text-sm">{typeMeta.icon}</span>
                                    <span className="font-bold">{typeLabel}</span>
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-on-surface-variant">
                                  {formatPlatformName(item.paymentPlatform, item.paymentMethod)}
                                </td>
                                <td className="px-6 py-4 text-right font-bold text-white">
                                  {item.type === "deposit" ? (
                                    <>
                                      + {symbol} {new Intl.NumberFormat('es-ES').format(parseFloat(item.price).toFixed(2))}
                                      <span className="block text-[0.6875rem] font-normal text-on-surface-variant">
                                        {new Intl.NumberFormat('es-ES').format(item.chips)} fichas
                                      </span>
                                    </>
                                  ) : (
                                    <span className={typeMeta.color}>
                                      {item.chips >= 0 ? "+" : ""}{new Intl.NumberFormat('es-ES').format(item.chips)} fichas
                                    </span>
                                  )}
                                </td>
                                <td className="px-6 py-4 text-center">
                                  <span className={`px-3 py-1 rounded-full text-[0.625rem] font-bold uppercase tracking-wider ${statusMeta.className}`}>
                                    {statusMeta.label}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    ) : (
                      <div className="p-12 text-center text-on-surface-variant bg-[#12121A]">
                        <span className="material-symbols-outlined text-[48px] text-outline mb-2">history</span>
                        {paymentHistory.length === 0 ? (
                          <>
                            <p className="font-body-md text-body-md">No tienes transacciones registradas aún.</p>
                            <p className="text-xs text-outline mt-1">Los depósitos aprobados se mostrarán en esta lista en tiempo real.</p>
                          </>
                        ) : (
                          <>
                            <p className="font-body-md text-body-md">
                              No tenés movimientos de tipo "{HISTORY_TYPE_LABELS[historyTypeFilter] || historyTypeFilter}".
                            </p>
                            <button
                              type="button"
                              onClick={() => setHistoryTypeFilter("all")}
                              className="text-xs text-primary hover:underline mt-1 bg-transparent border-0 cursor-pointer p-0"
                            >
                              Ver todos los movimientos
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

              </div>
            )}

          </div>

        </div>

      </main>
    </PayPalScriptProvider>
  );
}
