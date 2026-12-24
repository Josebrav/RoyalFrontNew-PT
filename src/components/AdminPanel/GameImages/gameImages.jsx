import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import Swal from "sweetalert2";
import API_URL from "../../../api/rutaApi";
import { fetchSiteContent } from "../../../redux/actions";
import { swalThemeConfig } from "../../../utils/formatters";
import EditableImage from "../../ui/EditableImage";
import { GAMES_CATALOG, CATEGORY_META, CATEGORY_ORDER } from "../../../data/gamesCatalog";

/** Panel para que admin/mod gestionen por separado la miniatura y el banner de cada juego. */
export default function GameImages() {
  const navigate = useNavigate();
  const currentUser = useSelector((state) => state.currentUser);
  const canAccess = currentUser?.role === "admin" || currentUser?.role === "mod";
  const dispatch = useDispatch();
  const [optimizing, setOptimizing] = useState(false);

  // Re-sube achicadas y en WEBP las imagenes que se subieron antes de que el back las optimizara solo
  // (POST /site-content/optimize-images). Las originales quedan guardadas en S3.
  const handleOptimize = async () => {
    const { isConfirmed } = await Swal.fire({
      title: "Optimizar imágenes subidas",
      text: "Achica y pasa a WEBP los banners, miniaturas, noticias y ofertas de más de 200 KB, para que la página cargue más rápido. Se ven igual. Puede tardar un par de minutos.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Optimizar",
      cancelButtonText: "Cancelar",
      ...swalThemeConfig,
    });
    if (!isConfirmed) return;
    setOptimizing(true);
    try {
      const { data } = await axios.post(`${API_URL}/site-content/optimize-images`, null, { timeout: 10 * 60 * 1000 });
      dispatch(fetchSiteContent());
      Swal.fire({
        title: "Listo",
        text: `Revisadas: ${data.checked}. Optimizadas: ${data.optimized} (${Math.round(data.savedKb / 1024)} MB menos).${data.failed ? ` Fallaron: ${data.failed}.` : ""}`,
        icon: "success",
        ...swalThemeConfig,
      });
    } catch (error) {
      Swal.fire({
        title: "No terminó de responder",
        text: error.response?.data?.message || "El servidor puede seguir optimizando en segundo plano. Recargá la página en unos minutos.",
        icon: "info",
        ...swalThemeConfig,
      });
    } finally {
      setOptimizing(false);
    }
  };

  if (!canAccess) {
    return (
      <div className="bg-background text-on-background min-h-screen pt-20 pb-12 flex items-center justify-center">
        <div className="text-center max-w-md px-6">
          <span className="material-symbols-outlined text-5xl text-on-surface-variant mb-4 block">lock</span>
          <h2 className="font-headline-md text-headline-md text-white mb-2">Acceso Restringido</h2>
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="px-6 py-2.5 rounded-xl border border-outline-variant/30 text-on-surface font-label-lg hover:bg-surface-variant/20 transition-all mt-4"
          >
            Volver al Panel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background text-on-background min-h-screen pt-20 pb-12">
      <div className="px-margin-desktop max-w-container-max mx-auto mb-8">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="font-headline-lg text-headline-lg text-on-background mb-2">Imágenes de Juegos</h1>
            <p className="text-on-surface-variant font-body-sm max-w-2xl">
              Usá el lápiz para cambiar por separado la miniatura vertical de las tarjetas y el banner horizontal
              del detalle. Incluye los juegos próximos para poder dejarles las imágenes listas antes de que se activen.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
          {currentUser?.role === "admin" && (
            <button
              onClick={handleOptimize}
              disabled={optimizing}
              className="px-5 py-2.5 rounded-xl border border-primary/40 text-primary font-label-lg hover:bg-primary/10 transition-all flex items-center gap-2 disabled:opacity-60 disabled:cursor-wait cursor-pointer bg-transparent"
            >
              <span className={`material-symbols-outlined text-[18px] ${optimizing ? "animate-spin" : ""}`}>{optimizing ? "progress_activity" : "compress"}</span>
              {optimizing ? "Optimizando…" : "Optimizar imágenes subidas"}
            </button>
          )}
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="px-6 py-2.5 rounded-xl border border-outline-variant/30 text-on-surface font-label-lg hover:bg-surface-variant/20 transition-all flex items-center gap-2 flex-shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">dashboard</span>
            Volver al Panel
          </button>
          </div>
        </div>

        <div className="space-y-10">
          {CATEGORY_ORDER.map((categoryKey) => {
            const games = GAMES_CATALOG.filter((g) => g.category === categoryKey);
            if (games.length === 0) return null;
            const meta = CATEGORY_META[categoryKey];

            return (
              <section key={categoryKey}>
                <h2 className={`text-xs font-black uppercase tracking-widest mb-4 ${meta.className}`}>{meta.label}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {games.map((game) => (
                    <div key={game.slug} className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="relative aspect-[3/4] rounded-xl overflow-hidden border border-outline-variant/20 bg-surface-container-high">
                          <EditableImage
                            contentKey={`games.${game.slug}.thumbnail`}
                            fallbackSrc={game.image}
                            fallbackIcon={game.icon}
                            alt={`${game.name} - miniatura`}
                            className="w-full h-full object-cover"
                            recommendedSize="600×800px aprox. (vertical), JPG o PNG"
                          />
                        </div>
                        <p className="mt-1 text-center text-xs text-on-surface-variant">Tarjetas</p>
                      </div>
                      <div>
                        <div className="relative aspect-[3/1] rounded-xl overflow-hidden border border-outline-variant/20 bg-surface-container-high">
                          <EditableImage
                            contentKey={`games.${game.slug}.cover`}
                            fallbackSrc={game.image}
                            fallbackIcon={game.icon}
                            alt={`${game.name} - banner del detalle`}
                            className="w-full h-full object-cover"
                            recommendedSize="1200×400px aprox. (horizontal), JPG o PNG"
                          />
                        </div>
                        <p className="mt-1 text-center text-xs text-on-surface-variant">Detalle</p>
                      </div>
                      <div className="col-span-2 text-center">
                        <p className="font-bold text-label-md text-white truncate">{game.name}</p>
                        <span
                          className={`inline-block mt-0.5 text-[0.5625rem] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            game.status === "active"
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                              : "text-on-surface-variant/70 border border-outline-variant/30"
                          }`}
                        >
                          {game.status === "active" ? "Activo" : "Próximamente"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
