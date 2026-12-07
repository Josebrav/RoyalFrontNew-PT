import { useEffect, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import API_URL from "../../../api/rutaApi";

const LANGS = [
  { id: "", label: "Todos los idiomas" },
  { id: "es", label: "Español" },
  { id: "pt", label: "Português" },
  { id: "en", label: "English" },
];

/**
 * Notificaciones push de la app Android (Firebase): llegan al teléfono aunque la app esté cerrada.
 * Se manda a todos, a un idioma o a un solo jugador (nick).
 */
export default function PushAdmin() {
  const navigate = useNavigate();
  const isAdmin = useSelector((state) => state.currentUser?.role) === "admin";
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [lang, setLang] = useState("");
  const [user, setUser] = useState("");
  const [sending, setSending] = useState(false);

  const load = () =>
    axios
      .get(`${API_URL}/admin/push`)
      .then(({ data }) => {
        setStats(data);
        setError("");
      })
      .catch(() => setError("No se pudieron cargar los teléfonos registrados."));

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin]);

  if (!isAdmin) return null;

  const destino = user.trim()
    ? `el jugador <b>${user.trim().replace(/</g, "&lt;")}</b>`
    : lang
      ? `los teléfonos en <b>${LANGS.find((l) => l.id === lang).label}</b> (${stats?.byLang?.[lang] ?? 0})`
      : `<b>todos</b> los teléfonos (${stats?.total ?? 0})`;

  const send = async () => {
    const ok = await Swal.fire({
      title: "Mandar notificación",
      html: `<div style="text-align:left"><b>${title.replace(/</g, "&lt;")}</b><br/>${body.replace(/</g, "&lt;")}</div><br/>A ${destino}.`,
      showCancelButton: true,
      confirmButtonText: "Mandar",
      cancelButtonText: "Cancelar",
    });
    if (!ok.isConfirmed) return;
    setSending(true);
    try {
      const { data } = await axios.post(`${API_URL}/admin/push/send`, { title: title.trim(), body: body.trim(), lang, user: user.trim() });
      Swal.fire({
        icon: data.sent > 0 ? "success" : "info",
        title: data.sent > 0 ? "Notificación enviada" : "No llegó a ningún teléfono",
        html: `Enviadas: <b>${data.sent}</b> de ${data.targets}${data.removed ? `<br/><small>${data.removed} teléfonos ya no tienen la app y se borraron de la lista.</small>` : ""}`,
      });
      load();
    } catch (e) {
      Swal.fire({ icon: "error", title: "No se mandó", text: e?.response?.data?.message || "Probá de nuevo." });
    } finally {
      setSending(false);
    }
  };

  const ready = title.trim() && body.trim() && !sending;

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-6 text-white">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-headline-md text-headline-md">Notificaciones de la app</h1>
          <p className="text-on-surface-variant text-sm max-w-xl">
            Llegan al celular de los jugadores que tienen la app de Android, aunque esté cerrada.
          </p>
          {stats && (
            <p className="text-on-surface-variant text-xs mt-1 tabular-nums">
              {stats.total} teléfonos · ES {stats.byLang.es} · PT {stats.byLang.pt} · EN {stats.byLang.en}
              {!stats.configured && <span className="text-red-400"> · Falta configurar Firebase en el servidor</span>}
            </p>
          )}
        </div>
        <button
          onClick={() => navigate("/admin/dashboard")}
          className="px-4 py-2 rounded-lg border border-outline-variant/40 hover:bg-surface-variant cursor-pointer"
        >
          Volver al Panel
        </button>
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="rounded-xl border border-outline-variant/30 bg-surface-container p-4 md:p-5 space-y-4">
        <label className="block space-y-1">
          <span className="text-sm font-bold">Título</span>
          <input
            id="push-title"
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="🎁 ¡Fichas de regalo!"
            className="w-full h-10 px-3 rounded-lg bg-black/30 border border-outline-variant/40"
          />
          <span className="text-xs text-on-surface-variant tabular-nums">{title.length}/80</span>
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-bold">Texto</span>
          <textarea
            id="push-body"
            maxLength={300}
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Entrá hoy y reclamá tu bono diario."
            className="w-full px-3 py-2 rounded-lg bg-black/30 border border-outline-variant/40 resize-y"
          />
          <span className="text-xs text-on-surface-variant tabular-nums">{body.length}/300</span>
        </label>
        <div className="flex flex-wrap gap-4">
          <label className="space-y-1">
            <span className="text-sm font-bold block">Idioma de la app</span>
            <select
              id="push-lang"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              disabled={!!user.trim()}
              className="h-10 px-3 rounded-lg bg-black/30 border border-outline-variant/40 disabled:opacity-40"
            >
              {LANGS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 flex-1 min-w-[180px]">
            <span className="text-sm font-bold block">Solo a un jugador (opcional)</span>
            <input
              id="push-user"
              maxLength={60}
              value={user}
              onChange={(e) => setUser(e.target.value)}
              placeholder="Nick del jugador"
              className="w-full h-10 px-3 rounded-lg bg-black/30 border border-outline-variant/40"
            />
          </label>
        </div>

        <div className="rounded-lg bg-black/30 border border-outline-variant/20 p-3 flex gap-3 items-start">
          <span className="material-symbols-outlined text-amber-300">notifications</span>
          <div className="min-w-0">
            <div className="text-xs text-on-surface-variant">Royal Juegos · ahora</div>
            <div className="font-bold break-words">{title || "Título de la notificación"}</div>
            <div className="text-sm text-on-surface-variant break-words">{body || "Texto de la notificación"}</div>
          </div>
        </div>

        <button
          type="button"
          disabled={!ready}
          onClick={send}
          className="px-5 h-10 rounded-lg gold-gradient text-black font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          {sending ? "Mandando…" : "Mandar notificación"}
        </button>
      </div>
    </div>
  );
}
