import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import axios from "axios";
import Swal from "sweetalert2";
import API_URL from "../../api/rutaApi";
import { updateUserProfile } from "../../redux/actions/index";
import { swalThemeConfig } from "../../utils/formatters";
import { t } from "../../i18n/strings";

// Configuración de la cuenta (link "Configuración" de la barra izquierda): datos básicos del
// perfil y cambio de contraseña. Usa los mismos endpoints que el modal del perfil:
// PATCH /actualizar-usuario/:id y PATCH /users/:id/password.
const COUNTRIES = [
  { value: "argentina", label: "Argentina" },
  { value: "brasil", label: "Brasil" },
  { value: "colombia", label: "Colombia" },
  { value: "Estados Unidos", label: "Estados Unidos / USA" },
  { value: "espana", label: "España" },
  { value: "mexico", label: "México" },
  { value: "resto del mundo", label: "Resto del mundo / Other" },
];

const inputCls =
  "w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface input-glow font-body-md text-sm";
const labelCls = "text-xs font-bold text-on-surface-variant block uppercase tracking-wider mb-2";

const errorText = (e, fallback) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(" · ") : m || fallback;
};

function Section({ icon, title, hint, children }) {
  return (
    <section className="glass-card rounded-2xl border border-outline-variant/20 p-5 md:p-7 mb-6">
      <h2 className="text-lg font-bold text-on-surface flex items-center gap-2 mb-1">
        <span className="material-symbols-outlined text-[22px] text-primary">{icon}</span>
        {title}
      </h2>
      {hint && <p className="text-sm text-on-surface-variant mb-5">{hint}</p>}
      {children}
    </section>
  );
}

export default function Configuracion() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.currentUser);

  const [form, setForm] = useState({ nick: "", email: "", age: "", country: "", description: "" });
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [savingPw, setSavingPw] = useState(false);
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    setForm({
      nick: user.nick || "",
      email: user.email || "",
      age: user.age ?? "",
      country: user.country || "",
      description: user.description || "",
    });
  }, [user?.id, user?.nick, user?.email, user?.age, user?.country, user?.description]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const onPwChange = (e) => setPw({ ...pw, [e.target.name]: e.target.value });

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    const data = {};
    for (const k of ["nick", "email", "country", "description"]) {
      const v = (form[k] || "").trim();
      if (v !== (user[k] || "")) data[k] = v;
    }
    if (String(form.age) !== String(user.age ?? "")) {
      if (form.age !== "" && (!Number.isInteger(Number(form.age)) || Number(form.age) < 18 || Number(form.age) > 120)) {
        Swal.fire({ ...swalThemeConfig, icon: "warning", title: t("config.edadInvalida") });
        return;
      }
      if (form.age !== "") data.age = Number(form.age);
    }
    if (!Object.keys(data).length) {
      Swal.fire({ ...swalThemeConfig, icon: "info", title: t("config.sinCambios") });
      return;
    }
    setSaving(true);
    try {
      await dispatch(updateUserProfile(user.id, data));
      Swal.fire({ ...swalThemeConfig, icon: "success", title: t("config.guardado") });
    } catch (err) {
      const msg = errorText(err, "");
      Swal.fire({
        ...swalThemeConfig,
        icon: "error",
        title: t("config.noGuardado"),
        text: /nick already exists/i.test(msg) ? t("config.nickOcupado") : /email/i.test(msg) && /exist/i.test(msg) ? t("config.emailOcupado") : msg,
      });
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    if (pw.newPassword.length < 6) {
      Swal.fire({ ...swalThemeConfig, icon: "warning", title: t("config.pwCorta") });
      return;
    }
    if (pw.newPassword !== pw.confirmPassword) {
      Swal.fire({ ...swalThemeConfig, icon: "warning", title: t("config.pwNoCoinciden") });
      return;
    }
    setSavingPw(true);
    try {
      await axios.patch(`${API_URL}/users/${user.id}/password`, {
        currentPassword: pw.currentPassword,
        newPassword: pw.newPassword,
      });
      setPw({ currentPassword: "", newPassword: "", confirmPassword: "" });
      Swal.fire({ ...swalThemeConfig, icon: "success", title: t("config.pwCambiada") });
    } catch (err) {
      const msg = errorText(err, "");
      Swal.fire({
        ...swalThemeConfig,
        icon: "error",
        title: t("config.pwNoCambiada"),
        text: /google/i.test(msg) ? t("config.pwGoogle") : /incorrecta|incorrect/i.test(msg) ? t("config.pwActualMal") : msg,
      });
    } finally {
      setSavingPw(false);
    }
  };

  if (!user?.id) return null;
  const pwType = showPw ? "text" : "password";

  return (
    <div className="bg-background text-on-background min-h-screen pt-20 pb-16">
      <div className="px-4 md:px-margin-desktop max-w-3xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl md:text-4xl font-black tracking-tight flex items-center gap-3 text-on-surface">
            <span className="w-12 h-12 rounded-2xl inline-flex items-center justify-center material-symbols-outlined text-[28px] text-[#0A0A0F] gold-gradient">
              settings
            </span>
            {t("config.titulo")}
          </h1>
          <p className="text-on-surface-variant mt-2">{t("config.subtitulo")}</p>
        </header>

        <Section icon="person" title={t("config.datos")} hint={t("config.datosHint")}>
          <form onSubmit={saveProfile} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="cfg-nick" className={labelCls}>{t("config.nick")}</label>
              <input id="cfg-nick" className={inputCls} name="nick" value={form.nick} onChange={onChange} required autoComplete="username" />
            </div>
            <div>
              <label htmlFor="cfg-email" className={labelCls}>{t("config.email")}</label>
              <input id="cfg-email" className={inputCls} type="email" name="email" value={form.email} onChange={onChange} required autoComplete="email" />
            </div>
            <div>
              <label htmlFor="cfg-age" className={labelCls}>{t("config.edad")}</label>
              <input id="cfg-age" className={inputCls} type="number" min="18" max="120" name="age" value={form.age} onChange={onChange} />
            </div>
            <div>
              <label htmlFor="cfg-country" className={labelCls}>{t("config.pais")}</label>
              <select id="cfg-country" className={inputCls} name="country" value={form.country} onChange={onChange}>
                <option value="">{t("config.elegirPais")}</option>
                {COUNTRIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="cfg-desc" className={labelCls}>{t("config.descripcion")}</label>
              <textarea id="cfg-desc" rows="3" maxLength={300} className={`${inputCls} resize-none`} name="description" value={form.description} onChange={onChange} />
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button type="submit" disabled={saving} className="gold-gradient text-[#0A0A0F] px-8 py-3 rounded-lg font-bold uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all border-0 cursor-pointer disabled:opacity-50">
                {saving ? t("config.guardando") : t("config.guardar")}
              </button>
            </div>
          </form>
        </Section>

        <Section icon="lock" title={t("config.contrasena")} hint={t("config.contrasenaHint")}>
          <form onSubmit={changePassword} className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label htmlFor="cfg-pw-actual" className={labelCls}>{t("config.pwActual")}</label>
              <input id="cfg-pw-actual" className={inputCls} type={pwType} name="currentPassword" value={pw.currentPassword} onChange={onPwChange} required autoComplete="current-password" />
            </div>
            <div>
              <label htmlFor="cfg-pw-nueva" className={labelCls}>{t("config.pwNueva")}</label>
              <input id="cfg-pw-nueva" className={inputCls} type={pwType} name="newPassword" value={pw.newPassword} onChange={onPwChange} required minLength={6} autoComplete="new-password" />
            </div>
            <div>
              <label htmlFor="cfg-pw-repetir" className={labelCls}>{t("config.pwRepetir")}</label>
              <input id="cfg-pw-repetir" className={inputCls} type={pwType} name="confirmPassword" value={pw.confirmPassword} onChange={onPwChange} required minLength={6} autoComplete="new-password" />
            </div>
            <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="cfg-pw-ver" className="flex items-center gap-2 text-sm text-on-surface-variant cursor-pointer select-none">
                <input id="cfg-pw-ver" type="checkbox" checked={showPw} onChange={(e) => setShowPw(e.target.checked)} />
                {t("config.pwMostrar")}
              </label>
              <button type="submit" disabled={savingPw} className="px-8 py-3 border border-primary/40 rounded-lg font-bold uppercase tracking-wider text-primary hover:bg-primary/10 transition-all bg-transparent cursor-pointer disabled:opacity-50">
                {savingPw ? t("config.guardando") : t("config.pwBoton")}
              </button>
            </div>
          </form>
        </Section>

        <Section icon="manage_accounts" title={t("config.mas")}>
          <div className="flex flex-col gap-2 text-sm">
            <Link to="/perfil" className="text-primary hover:underline w-fit">{t("config.irPerfil")}</Link>
            <Link to="/eliminar-cuenta" className="text-error hover:underline w-fit">{t("config.eliminar")}</Link>
          </div>
        </Section>
      </div>
    </div>
  );
}
