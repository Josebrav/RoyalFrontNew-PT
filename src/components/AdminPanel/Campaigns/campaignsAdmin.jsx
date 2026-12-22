import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import API_URL from "../../../api/rutaApi";

const GLASS = "rounded-2xl border border-white/10 bg-[#16151c]/80 backdrop-blur-md shadow-[0_10px_40px_rgba(0,0,0,0.35)]";
const INPUT =
  "w-full bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-on-surface outline-none focus:border-primary/70 focus:bg-white/[0.07] transition-colors";
const fmt = (n) => new Intl.NumberFormat("es-ES").format(n || 0);

const TEMPLATES = [
  { id: "oferta", label: "Oferta", icon: "local_offer", desc: "Promo de fichas, 10x1, descuentos", color: "from-[#f5d980] to-[#ec4899]" },
  { id: "juego", label: "Juego nuevo", icon: "sports_esports", desc: "Presentar un juego", color: "from-[#22d3ee] to-[#7c3aed]" },
  { id: "aviso", label: "Novedad", icon: "campaign", desc: "Eventos, avisos, cambios", color: "from-[#a78bfa] to-[#22d3ee]" },
  { id: "libre", label: "Libre", icon: "edit_note", desc: "Sin etiqueta, mail simple", color: "from-[#f5d980] to-[#7c3aed]" },
];
const LANGS = [
  { id: "es", label: "Español", site: "royaljuegos.com" },
  { id: "pt", label: "Português", site: "royalgames.lat" },
  { id: "en", label: "English", site: "royal-games.fun" },
];
const STATUS = {
  sending: { label: "Enviando", cls: "bg-[#8ad8ff]/15 text-[#8ad8ff] border-[#8ad8ff]/30" },
  paused: { label: "En pausa", cls: "bg-[#f5b942]/15 text-[#f5b942] border-[#f5b942]/30" },
  done: { label: "Enviada", cls: "bg-green-400/15 text-green-300 border-green-400/30" },
  cancelled: { label: "Cancelada", cls: "bg-white/10 text-on-surface-variant border-white/10" },
};
const EMPTY = { subject: "", preheader: "", title: "", body: "", imageUrl: "", buttonText: "", buttonUrl: "" };

const errMsg = (e) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(" · ") : m || e?.message || "Error";
};

const Field = ({ label, hint, children }) => (
  <label className="block">
    <span className="block text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">{label}</span>
    {children}
    {hint && <span className="block text-[0.6875rem] text-on-surface-variant/80 mt-1">{hint}</span>}
  </label>
);

const Section = ({ n, title, children, right }) => (
  <div className={`${GLASS} p-5`}>
    <div className="flex items-center justify-between gap-3 mb-4">
      <h2 className="font-bold text-on-surface flex items-center gap-2.5">
        <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#f5d980] to-[#c9a84c] text-[#1a1a1f] text-sm font-black flex items-center justify-center">{n}</span>
        {title}
      </h2>
      {right}
    </div>
    {children}
  </div>
);

/**
 * Campañas de mail por Amazon SES: plantilla → contenido → público → prueba → enviar.
 * Solo llega a quienes aceptaron recibir ofertas; cada mail trae baja en un clic.
 */
export default function CampaignsAdmin() {
  const navigate = useNavigate();
  const role = useSelector((s) => s.currentUser?.role);
  const [status, setStatus] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [template, setTemplate] = useState("oferta");
  const [lang, setLang] = useState("es");
  const [content, setContent] = useState(EMPTY);
  const [filters, setFilters] = useState({ sameLang: true, countries: "", registeredWithinDays: "", activeWithinDays: "", inactiveDays: "" });
  const [audience, setAudience] = useState(null);
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewSubject, setPreviewSubject] = useState("");
  const [previewMobile, setPreviewMobile] = useState(false);
  const [testTo, setTestTo] = useState("");
  const [busy, setBusy] = useState("");
  const fileRef = useRef(null);

  useEffect(() => {
    if (role && role !== "admin") navigate("/admin/dashboard");
  }, [role, navigate]);

  const loadStatus = useCallback(() => {
    return axios
      .get(`${API_URL}/admin/campaigns`)
      .then((r) => {
        setStatus(r.data);
        setLoadError("");
      })
      .catch((e) => setLoadError(errMsg(e)));
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  // Refresca mientras haya una campaña enviándose.
  const anySending = status?.campaigns?.some((c) => c.status === "sending");
  useEffect(() => {
    if (!anySending) return undefined;
    const t = setInterval(loadStatus, 5000);
    return () => clearInterval(t);
  }, [anySending, loadStatus]);

  const set = (k) => (e) => setContent((c) => ({ ...c, [k]: e.target.value }));
  const setF = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const apiFilters = () => {
    const num = (v) => (v === "" || v == null ? undefined : Math.max(1, parseInt(v, 10) || 0) || undefined);
    return {
      lang: filters.sameLang ? lang : "all",
      countries: filters.countries
        .split(/[\s,;]+/)
        .map((c) => c.trim().toUpperCase())
        .filter((c) => /^[A-Z]{2}$/.test(c)),
      registeredWithinDays: num(filters.registeredWithinDays),
      activeWithinDays: num(filters.activeWithinDays),
      inactiveDays: num(filters.inactiveDays),
    };
  };

  // Vista previa (con pausa al tipear).
  useEffect(() => {
    if (!content.subject.trim() && !content.title.trim() && !content.body.trim()) {
      setPreviewHtml("");
      return undefined;
    }
    const t = setTimeout(() => {
      const c = {
        ...content,
        subject: content.subject || "(sin asunto)",
        title: content.title || "(sin título)",
        body: content.body || "(sin texto)",
        buttonUrl: /^https?:\/\//i.test(content.buttonUrl) ? content.buttonUrl : "",
        buttonText: /^https?:\/\//i.test(content.buttonUrl) ? content.buttonText : "",
      };
      axios
        .post(`${API_URL}/admin/campaigns/preview`, { template, lang, content: c })
        .then((r) => {
          setPreviewHtml(r.data.html);
          setPreviewSubject(r.data.subject);
        })
        .catch(() => {});
    }, 450);
    return () => clearTimeout(t);
  }, [content, template, lang]);

  // Cantidad de destinatarios.
  const filtersKey = JSON.stringify([filters, lang]);
  useEffect(() => {
    const t = setTimeout(() => {
      axios
        .post(`${API_URL}/admin/campaigns/audience`, { filters: apiFilters() })
        .then((r) => setAudience(r.data))
        .catch(() => setAudience(null));
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey]);

  const uploadImage = async (file) => {
    if (!file) return;
    setBusy("image");
    try {
      const fd = new FormData();
      fd.append("image", file);
      const { data } = await axios.post(`${API_URL}/admin/campaigns/image`, fd);
      setContent((c) => ({ ...c, imageUrl: data.url }));
    } catch (e) {
      Swal.fire({ icon: "error", title: "No se pudo subir la imagen", text: errMsg(e), background: "#16151c", color: "#fff" });
    } finally {
      setBusy("");
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const validate = () => {
    if (!content.subject.trim()) return "Falta el asunto.";
    if (!content.title.trim()) return "Falta el título.";
    if (!content.body.trim()) return "Falta el texto.";
    if (content.buttonText.trim() && !/^https?:\/\//i.test(content.buttonUrl.trim())) return "El botón necesita un link que empiece con https://";
    return "";
  };

  const sendTest = async () => {
    const v = validate();
    if (v) return Swal.fire({ icon: "warning", title: v, background: "#16151c", color: "#fff" });
    setBusy("test");
    try {
      const { data } = await axios.post(`${API_URL}/admin/campaigns/test`, { template, lang, content, to: testTo.trim() || undefined });
      Swal.fire({ icon: "success", title: "Prueba enviada", text: `Revisá ${data.to} (mirá también en spam/promociones).`, background: "#16151c", color: "#fff" });
    } catch (e) {
      Swal.fire({ icon: "error", title: "No se pudo enviar la prueba", text: errMsg(e), background: "#16151c", color: "#fff" });
    } finally {
      setBusy("");
    }
  };

  const sendCampaign = async () => {
    const v = validate();
    if (v) return Swal.fire({ icon: "warning", title: v, background: "#16151c", color: "#fff" });
    const total = audience?.total || 0;
    if (!total) return Swal.fire({ icon: "warning", title: "No hay destinatarios con esos filtros", background: "#16151c", color: "#fff" });
    const ok = await Swal.fire({
      icon: "question",
      title: `¿Enviar a ${fmt(total)} usuarios?`,
      html: `<b>${content.subject.replace(/</g, "&lt;")}</b><br/><small>Se manda en segundo plano; podés cancelarla mientras se envía.</small>`,
      showCancelButton: true,
      confirmButtonText: "Sí, enviar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#c9a84c",
      background: "#16151c",
      color: "#fff",
    });
    if (!ok.isConfirmed) return;
    setBusy("send");
    try {
      const { data } = await axios.post(`${API_URL}/admin/campaigns`, { template, lang, content, filters: apiFilters() });
      Swal.fire({ icon: "success", title: "Campaña en marcha", text: `Se está enviando a ${fmt(data.total)} usuarios.`, background: "#16151c", color: "#fff" });
      setContent(EMPTY);
      loadStatus();
    } catch (e) {
      Swal.fire({ icon: "error", title: "No se pudo enviar", text: errMsg(e), background: "#16151c", color: "#fff" });
    } finally {
      setBusy("");
    }
  };

  const action = async (id, what) => {
    if (what === "cancel") {
      const ok = await Swal.fire({
        icon: "warning",
        title: "¿Cancelar la campaña?",
        text: "Los que ya la recibieron no cambian; al resto no se les manda.",
        showCancelButton: true,
        confirmButtonText: "Sí, cancelar",
        cancelButtonText: "No",
        background: "#16151c",
        color: "#fff",
      });
      if (!ok.isConfirmed) return;
    }
    try {
      await axios.post(`${API_URL}/admin/campaigns/${id}/${what}`);
      loadStatus();
    } catch (e) {
      Swal.fire({ icon: "error", title: errMsg(e), background: "#16151c", color: "#fff" });
    }
  };

  const acc = status?.account;

  return (
    <div className="bg-background text-on-background min-h-screen pt-20 pb-12">
      <div className="px-4 md:px-margin-desktop max-w-container-max mx-auto">
        {/* Encabezado */}
        <div className="flex flex-wrap justify-between items-end gap-4 mb-6">
          <div className="flex items-center gap-4">
            <span className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#f5d980] to-[#c9a84c] text-[#1a1a1f] flex items-center justify-center shadow-[0_0_30px_rgba(245,217,128,0.35)]">
              <span className="material-symbols-outlined text-[2rem]">forward_to_inbox</span>
            </span>
            <div>
              <h1 className="font-headline-lg text-headline-lg mb-0.5 bg-gradient-to-r from-[#fff3c4] via-[#f5d980] to-[#c9a84c] bg-clip-text text-transparent">
                Campañas de mail
              </h1>
              <p className="text-on-surface-variant text-sm">Elegí una plantilla, escribí el mail, mirá cómo queda y mandalo. Solo llega a quienes aceptaron recibir ofertas.</p>
            </div>
          </div>
        </div>

        {/* Estado del envío (Brevo o Amazon SES) */}
        {loadError && <p className="text-error text-sm mb-4">{loadError}</p>}
        {status && (
          <div className={`${GLASS} p-4 mb-5 flex flex-wrap items-center gap-x-6 gap-y-3`}>
            {!status.configured ? (
              <p className="text-sm text-[#f5b942] flex items-center gap-2">
                <span className="material-symbols-outlined">warning</span>
                No hay con qué mandar mails: faltan las claves de Brevo (BREVO_API_KEY) o de Amazon SES en el servidor. Podés armar el mail y ver la vista previa, pero no enviar.
              </p>
            ) : status.error ? (
              <p className="text-sm text-error flex items-center gap-2">
                <span className="material-symbols-outlined">error</span>
                No se pudo consultar {status.provider === "brevo" ? "Brevo" : "Amazon SES"}: {status.error}
              </p>
            ) : (
              <>
                <span className="inline-flex items-center gap-2 text-sm text-green-300">
                  <span className="w-2 h-2 rounded-full bg-green-400" /> {status.provider === "brevo" ? `Brevo conectado${acc?.plan ? ` (plan ${acc.plan})` : ""}` : "Amazon SES conectado"}
                </span>
                <span className="text-sm text-on-surface-variant">
                  Envía desde <b className="text-on-surface">{status.from}</b>
                </span>
                {acc && (
                  <span className="text-sm text-on-surface-variant">
                    {status.provider === "brevo" ? "Cupo de campañas hoy" : "Cupo de hoy"}: <b className="text-on-surface">{fmt(acc.sentLast24h)}</b> / {fmt(acc.max24h)}
                    {status.provider === "brevo" ? " (el resto queda para los mails de la página)" : ` · ${acc.maxRate} por segundo`}
                  </span>
                )}
                {status.provider === "brevo" && (
                  <span className="px-2.5 py-1 rounded-full bg-[#22d3ee]/10 border border-[#22d3ee]/30 text-[#7dd3fc] text-xs font-bold">
                    Si una campaña no entra en el día sigue sola al otro día. Primero van los que más abren y cliquean, los que entraron hace poco y los que cargan.
                  </span>
                )}
                {acc?.sandbox && (
                  <span className="px-2.5 py-1 rounded-full bg-[#f5b942]/15 border border-[#f5b942]/30 text-[#f5b942] text-xs font-bold">
                    Modo prueba: solo manda a mails verificados en Amazon
                  </span>
                )}
                <span className="text-sm text-on-surface-variant">
                  Bloqueados por rebote/spam: <b className="text-on-surface">{fmt(status.suppressed)}</b>
                </span>
              </>
            )}
          </div>
        )}

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
          {/* Formulario */}
          <div className="space-y-5 min-w-0">
            <Section n={1} title="Plantilla e idioma">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemplate(t.id)}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      template === t.id ? "border-[#f5d980]/70 bg-[#f5d980]/10 shadow-[0_0_20px_rgba(245,217,128,0.15)]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                    }`}
                  >
                    <span className={`w-9 h-9 rounded-lg bg-gradient-to-br ${t.color} text-[#1a1a1f] flex items-center justify-center mb-2`}>
                      <span className="material-symbols-outlined text-[1.2rem]">{t.icon}</span>
                    </span>
                    <span className="block font-bold text-sm text-on-surface">{t.label}</span>
                    <span className="block text-[0.6875rem] text-on-surface-variant leading-tight">{t.desc}</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {LANGS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLang(l.id)}
                    className={`px-3.5 py-2 rounded-xl text-sm font-bold border transition-all ${
                      lang === l.id ? "bg-gradient-to-br from-[#f5d980] to-[#c9a84c] text-[#1a1a1f] border-transparent" : "border-white/10 bg-white/[0.03] text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {l.label} <span className="font-normal opacity-70 text-xs">· {l.site}</span>
                  </button>
                ))}
              </div>
            </Section>

            <Section n={2} title="Contenido">
              <div className="space-y-4">
                <Field label="Asunto" hint="Lo que se ve en la bandeja de entrada. Podés usar {nick} para poner el nombre del jugador.">
                  <input className={INPUT} maxLength={150} value={content.subject} onChange={set("subject")} placeholder="🎁 {nick}, ¡hoy tenés fichas x10!" />
                </Field>
                <Field label="Texto de vista previa (opcional)" hint="La línea gris que aparece al lado del asunto en Gmail.">
                  <input className={INPUT} maxLength={200} value={content.preheader} onChange={set("preheader")} placeholder="Solo por 24 horas, no te lo pierdas" />
                </Field>
                <Field label="Título">
                  <input className={INPUT} maxLength={150} value={content.title} onChange={set("title")} placeholder="¡Black Friday 10x1!" />
                </Field>
                <Field label="Texto" hint="Dejá una línea en blanco para separar párrafos. **así** sale en negrita. {nick} = nombre del jugador.">
                  <textarea className={`${INPUT} min-h-[9rem] resize-y`} maxLength={5000} value={content.body} onChange={set("body")} placeholder={"Hoy cargás y recibís **10 veces más fichas**.\n\nLa oferta dura solo 24 horas."} />
                </Field>
                <Field label="Imagen (opcional)" hint="Ancho ideal 1200 px. Se muestra arriba, debajo del logo.">
                  <div className="flex gap-2">
                    <input className={INPUT} value={content.imageUrl} onChange={set("imageUrl")} placeholder="https://... o subí una" />
                    <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="hidden" onChange={(e) => uploadImage(e.target.files?.[0])} />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      disabled={busy === "image"}
                      className="shrink-0 px-4 rounded-xl bg-white/[0.07] border border-white/10 text-sm font-bold hover:bg-white/10 disabled:opacity-50 flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[1.1rem]">upload</span>
                      {busy === "image" ? "Subiendo…" : "Subir"}
                    </button>
                  </div>
                  {content.imageUrl && <img src={content.imageUrl} alt="" className="mt-2 max-h-28 rounded-lg border border-white/10" />}
                </Field>
                <div className="grid grid-cols-1 md:grid-cols-[14rem_minmax(0,1fr)] gap-3">
                  <Field label="Texto del botón (opcional)">
                    <input className={INPUT} maxLength={40} value={content.buttonText} onChange={set("buttonText")} placeholder="Comprar fichas" />
                  </Field>
                  <Field label="Link del botón">
                    <input className={INPUT} maxLength={500} value={content.buttonUrl} onChange={set("buttonUrl")} placeholder={`https://www.${LANGS.find((l) => l.id === lang)?.site}/chips`} />
                  </Field>
                </div>
              </div>
            </Section>

            <Section
              n={3}
              title="¿A quién le llega?"
              right={
                <span className="px-3 py-1.5 rounded-full bg-[#f5d980]/10 border border-[#f5d980]/30 text-sm">
                  <b className="text-[#f5d980] text-base">{audience ? fmt(audience.total) : "…"}</b> <span className="text-on-surface-variant">destinatarios</span>
                </span>
              }
            >
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm text-on-surface cursor-pointer">
                  <input type="checkbox" checked={filters.sameLang} onChange={setF("sameLang")} />
                  Solo jugadores del idioma del mail ({LANGS.find((l) => l.id === lang)?.label}) — según su país
                </label>
                <Field label="Países (opcional)" hint="Códigos separados por coma, por ejemplo: AR, UY, ES. Vacío = todos.">
                  <input className={INPUT} value={filters.countries} onChange={setF("countries")} placeholder="AR, UY, ES" />
                </Field>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Field label="Registrados hace menos de" hint="días (vacío = todos)">
                    <input className={INPUT} type="number" min="1" value={filters.registeredWithinDays} onChange={setF("registeredWithinDays")} placeholder="30" />
                  </Field>
                  <Field label="Entraron en los últimos" hint="días (jugadores activos)">
                    <input className={INPUT} type="number" min="1" value={filters.activeWithinDays} onChange={setF("activeWithinDays")} placeholder="7" />
                  </Field>
                  <Field label="No entran hace más de" hint="días (para recuperarlos)">
                    <input className={INPUT} type="number" min="1" value={filters.inactiveDays} onChange={setF("inactiveDays")} placeholder="15" />
                  </Field>
                </div>
                {audience?.byCountry?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {audience.byCountry.map((c) => (
                      <span key={c.country} className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-xs text-on-surface">
                        {c.country} <b className="text-[#f5d980]">{fmt(c.n)}</b>
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-[0.6875rem] text-on-surface-variant">
                  Siempre se excluyen: quienes no aceptaron ofertas, bots, invitados, baneados y mails que rebotaron o marcaron spam.
                </p>
              </div>
            </Section>

            <Section n={4} title="Probar y enviar">
              <div className="flex flex-col md:flex-row gap-2 mb-3">
                <input className={INPUT} value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="Mail para la prueba (vacío = el tuyo)" />
                <button
                  type="button"
                  onClick={sendTest}
                  disabled={!!busy || !status?.configured}
                  className="shrink-0 px-5 py-2.5 rounded-xl bg-white/[0.07] border border-white/10 font-bold text-sm hover:bg-white/10 disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[1.1rem]">science</span>
                  {busy === "test" ? "Enviando…" : "Enviarme una prueba"}
                </button>
              </div>
              <button
                type="button"
                onClick={sendCampaign}
                disabled={!!busy || !status?.configured || !audience?.total}
                className="w-full py-3.5 rounded-xl bg-gradient-to-br from-[#f5d980] to-[#c9a84c] text-[#1a1a1f] font-black text-base shadow-[0_4px_18px_rgba(245,217,128,0.3)] hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-40 disabled:shadow-none flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined">send</span>
                {busy === "send" ? "Enviando…" : `Enviar campaña${audience?.total ? ` a ${fmt(audience.total)} usuarios` : ""}`}
              </button>
            </Section>
          </div>

          {/* Vista previa */}
          <div className={`${GLASS} overflow-hidden xl:sticky xl:top-24`}>
            <div className="px-5 py-3 border-b border-white/10 bg-gradient-to-r from-[#f5d980]/[0.08] to-transparent flex items-center justify-between gap-3">
              <h2 className="font-bold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-[#f5d980]">visibility</span> Vista previa
              </h2>
              <div className="flex p-0.5 rounded-lg bg-white/[0.05] border border-white/10">
                {[
                  { m: false, icon: "computer" },
                  { m: true, icon: "smartphone" },
                ].map((o) => (
                  <button
                    key={o.icon}
                    type="button"
                    onClick={() => setPreviewMobile(o.m)}
                    className={`px-2.5 py-1 rounded-md ${previewMobile === o.m ? "bg-white/15 text-on-surface" : "text-on-surface-variant"}`}
                  >
                    <span className="material-symbols-outlined text-[1.1rem]">{o.icon}</span>
                  </button>
                ))}
              </div>
            </div>
            {previewSubject && previewHtml && (
              <div className="px-5 py-2.5 border-b border-white/[0.06] text-sm">
                <span className="text-on-surface-variant">Asunto: </span>
                <b className="text-on-surface">{previewSubject}</b>
              </div>
            )}
            <div className="bg-[#0a0b1c] flex justify-center">
              {previewHtml ? (
                <iframe
                  title="Vista previa"
                  srcDoc={previewHtml}
                  sandbox=""
                  className="border-0 bg-[#0a0b1c] transition-all"
                  style={{ width: previewMobile ? 380 : "100%", height: "70vh" }}
                />
              ) : (
                <div className="h-[50vh] flex flex-col items-center justify-center text-on-surface-variant text-sm gap-2">
                  <span className="material-symbols-outlined text-[2.5rem] opacity-50">mark_email_unread</span>
                  Escribí el asunto, el título o el texto para ver cómo queda.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Historial */}
        <div className={`${GLASS} overflow-hidden mt-6`}>
          <div className="px-5 py-4 border-b border-white/10 bg-gradient-to-r from-[#f5d980]/[0.08] to-transparent flex items-center justify-between">
            <h2 className="font-bold text-lg text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-[#f5d980]">history</span> Campañas enviadas
            </h2>
            <button type="button" onClick={loadStatus} className="text-on-surface-variant hover:text-on-surface">
              <span className="material-symbols-outlined">refresh</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[0.6875rem] uppercase tracking-wider text-on-surface-variant bg-white/[0.03] border-b border-white/10">
                  <th className="px-4 py-3">Asunto</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Progreso</th>
                  <th className="px-4 py-3 text-right">Abrieron</th>
                  <th className="px-4 py-3 text-right">Clics</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {!status?.campaigns?.length ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-on-surface-variant">Todavía no enviaste campañas.</td>
                  </tr>
                ) : (
                  status.campaigns.map((c) => {
                    const done = c.sent + c.failed;
                    const pct = c.total ? Math.round((done / c.total) * 100) : 0;
                    const st = STATUS[c.status] || STATUS.done;
                    const rate = (n) => (c.sent ? `${Math.round((n / c.sent) * 100)}%` : "—");
                    return (
                      <tr key={c.id} className="border-b border-white/[0.05] last:border-0 hover:bg-white/[0.03] align-top">
                        <td className="px-4 py-3 max-w-[22rem]">
                          <p className="font-bold text-on-surface truncate">{c.subject}</p>
                          <p className="text-[0.6875rem] text-on-surface-variant">
                            {TEMPLATES.find((t) => t.id === c.template)?.label} · {c.lang.toUpperCase()} · por {c.createdByNick || "—"}
                          </p>
                          {c.note && <p className="text-[0.6875rem] text-[#f5b942] mt-1">{c.note}</p>}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-full border text-xs font-bold ${st.cls}`}>{st.label}</span>
                        </td>
                        <td className="px-4 py-3 min-w-[12rem]">
                          <div className="h-2 rounded-full bg-white/10 overflow-hidden mb-1">
                            <div className="h-full bg-gradient-to-r from-[#c9a84c] to-[#f5d980]" style={{ width: `${pct}%` }} />
                          </div>
                          <p className="text-[0.6875rem] text-on-surface-variant">
                            {fmt(c.sent)} de {fmt(c.total)} enviados{c.failed ? <span className="text-error"> · {fmt(c.failed)} fallaron</span> : null}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <b className="text-on-surface">{fmt(c.opened)}</b> <span className="text-on-surface-variant text-xs">{rate(c.opened)}</span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <b className="text-[#f5d980]">{fmt(c.clicked)}</b> <span className="text-on-surface-variant text-xs">{rate(c.clicked)}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-on-surface-variant text-xs">
                          {new Date(c.createdAt).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right">
                          {c.status === "paused" && (
                            <button type="button" onClick={() => action(c.id, "resume")} className="text-xs font-bold text-green-300 hover:underline mr-3">
                              Reanudar
                            </button>
                          )}
                          {(c.status === "sending" || c.status === "paused") && (
                            <button type="button" onClick={() => action(c.id, "cancel")} className="text-xs font-bold text-error hover:underline">
                              Cancelar
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <p className="px-5 py-3 text-[0.6875rem] text-on-surface-variant border-t border-white/[0.06]">
            "Abrieron" es aproximado: algunos correos (por ejemplo Gmail o Apple Mail) cargan las imágenes solos o las bloquean.
          </p>
        </div>
      </div>
    </div>
  );
}
