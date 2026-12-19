import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import API_URL from "../../api/rutaApi";
import axios from "axios";
import reportUser from "../../utils/reportUser";
import chipsIcon from "../../assets/chips.png";
import bannerPerfil from "../../assets/bannerperfil.png";
import bannerPerfilDorado from "../../assets/BannerPerfilDorado.png";
import bannerPerfilVerde from "../../assets/BannerPerfilVerde.png";
import insigniaAdmin from "../../assets/InsigniaAdmin.png";
import insigniaMod from "../../assets/InsigniaMod.png";
import AvatarImg from "../Avatar/avatarImg";
import FondosShop from "./fondosShop";
import CosmeticsModal from "../Cosmetics/cosmeticsModal";
import { CosmeticFrame, avatarSrcWith, useEquippedCosmetics } from "../../utils/cosmetics";
import { resolveAssetUrl } from "../../utils/assetUrl";
import { profileBackgroundImage, profileBackgroundTheme } from "../../data/profileBackgrounds";
import {
  viewedUserProfile,
  updateUserProfile,
  fetchRelationship,
  sendFriendRequest,
  acceptFriendRequest,
  removeFriend,
  fetchBlockStatus,
  blockUser,
  unblockUser,
  fetchUserTrophies,
  updateTrophy,
  deleteTrophy,
} from "./../../redux/actions/index";
import RankBadge from "../ui/RankBadge/rankBadge";
import { getRankMeta, RANK_META, RANK_BONUS_PERCENT, formatUsd } from "../../utils/rank";
import useRankStatus from "../../utils/useRankStatus";
import { swalThemeConfig } from "../../utils/formatters";
import { getGameByPlayPath } from "../../data/gamesCatalog";
import { BadgeImage, formatBadgeDate, formatSerial } from "../CommemorativeBadges/badgeUtils";

// Copa dorada para los trofeos cuya imagen no carga
const TROPHY_FALLBACK = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffe08f\"/><stop offset=\"1\" stop-color=\"#d97706\"/></linearGradient></defs><path fill=\"url(#g)\" d=\"M18 8h28v6h8v6c0 7-5 12-11 13-2 5-6 8-9 9v6h8v6H22v-6h8v-6c-3-1-7-4-9-9-6-1-11-6-11-13v-6h8zm-4 12c0 3 2 6 5 7-1-2-1-5-1-7zm36 0h-4c0 2 0 5-1 7 3-1 5-4 5-7z\"/></svg>");

const countryOptions = [
  { value: "argentina", label: "Argentina (ARS)" },
  { value: "brasil", label: "Brasil (BRL)" },
  { value: "colombia", label: "Colombia (COP)" },
  { value: "Estados Unidos", label: "Estados Unidos (USD)" },
  { value: "espana", label: "España (EUR)" },
  { value: "mexico", label: "México (MXN)" },
  { value: "resto del mundo", label: "Resto del Mundo (USD)" },
];

const Perfil = ({ isPublic = false }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userNick } = useParams();

  const currentUser = useSelector((state) => state.currentUser);
  const viewedUser = useSelector((state) => state.viewedUserProfile);
  const relationship = useSelector((state) =>
    viewedUser?.id ? state.friends.relationship[viewedUser.id] : null,
  );
  const blockStatus = useSelector((state) =>
    viewedUser?.id ? state.blocks.status[viewedUser.id] : null,
  );

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFondosOpen, setIsFondosOpen] = useState(false);
  const [isCosmeticsOpen, setIsCosmeticsOpen] = useState(false);
  const [previewBackground, setPreviewBackground] = useState(undefined);
  // Lo que quedo puesto despues de comprar/usar en la tienda (el perfil publico propio no se recarga solo)
  const [appliedBackground, setAppliedBackground] = useState(undefined);
  // Only meaningful for public profiles (isPublic=true) — tracks whether the nick lookup is
  // still in flight, failed (no such user), or resolved, since redux's viewedUserProfile
  // starts as an empty array (truthy!) so a plain `!user` check can't tell "not found" apart
  // from "not loaded yet".
  const [viewStatus, setViewStatus] = useState(isPublic ? "loading" : "ready");

  const user = isPublic ? viewedUser : currentUser;
  // Ownership is always derived from comparing IDs, never from which route/prop was used to
  // get here, so editing controls can never be exposed while looking at someone else's data.
  const isOwnProfile = !!currentUser?.id && !!user?.id && currentUser.id === user.id;
  const rankStatus = useRankStatus(isOwnProfile ? currentUser.id : null);

  // Declared this early (not further down with the other helpers) because the "Usuario
  // Baneado" branch below returns before reaching a later declaration — a `const` referenced
  // before its own line runs is a ReferenceError (temporal dead zone), not just "undefined".
  const capitalize = (text) => {
    if (!text) return text;
    return text.charAt(0).toUpperCase() + text.slice(1);
  };

  // Form states for updates
  const [formData, setFormData] = useState({
    nick: "",
    email: "",
    age: "",
    description: "",
    country: "",
    image: "",
  });

  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    if (!isPublic) {
      setViewStatus("ready");
      return;
    }
    let cancelled = false;
    setViewStatus("loading");
    dispatch(viewedUserProfile(userNick))
      .then(() => {
        if (!cancelled) setViewStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setViewStatus("not-found");
      });
    return () => {
      cancelled = true;
    };
  }, [dispatch, userNick, isPublic]);

  useEffect(() => {
    if (isPublic && viewedUser?.id && currentUser?.id && viewedUser.id !== currentUser.id) {
      dispatch(fetchRelationship(viewedUser.id));
      dispatch(fetchBlockStatus(viewedUser.id));
    }
  }, [dispatch, isPublic, viewedUser?.id, currentUser?.id]);

  // Trofeos de torneo otorgados desde el panel admin (ver TrophiesModule) — se muestran al final
  // del perfil, tanto en el propio como en el de otro jugador.
  const [trophies, setTrophies] = useState([]);
  useEffect(() => {
    if (!user?.id) {
      setTrophies([]);
      return;
    }
    let cancelled = false;
    dispatch(fetchUserTrophies(user.id))
      .then((data) => {
        if (!cancelled) setTrophies(data || []);
      })
      .catch(() => {
        if (!cancelled) setTrophies([]);
      });
    return () => {
      cancelled = true;
    };
  }, [dispatch, user?.id]);

  // Insignias conmemorativas (Primera Navidad, Fundador): trofeos con badgeKey y número de serie,
  // van en su propia vitrina arriba de los trofeos.
  const commemorativeBadges = trophies.filter((t) => t.badgeKey);
  const regularTrophies = trophies.filter((t) => !t.badgeKey);

  // Admin y mods pueden editar (imagen, nombre, descripción) y borrar los trofeos desde el perfil.
  const canManageTrophies = currentUser?.role === "admin" || currentUser?.role === "mod";
  const reloadTrophies = () =>
    dispatch(fetchUserTrophies(user.id))
      .then((data) => setTrophies(data || []))
      .catch(() => {});

  const editTrophy = async (trophy) => {
    const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const isVip = trophy.vipLevel != null;
    const field = "width:100%;margin:6px 0 12px;padding:8px 10px;border-radius:8px;border:1px solid #6b5a2e;background:#0d0f1f;color:#e9e1d7;font-size:14px";
    const label = "display:block;text-align:left;font-size:12px;color:#c9a84c;font-weight:700";
    const { value } = await Swal.fire({
      ...swalThemeConfig,
      title: "Editar trofeo",
      html: `
        <img id="tr-prev" src="${esc(resolveAssetUrl(trophy.imageUrl))}" alt="" style="width:120px;height:120px;object-fit:contain;margin:0 auto 12px;display:block;border-radius:12px;background:#0d0f1f" />
        <label style="${label}">Imagen nueva (JPG, PNG o WEBP; opcional)</label>
        <input id="tr-img" type="file" accept="image/png,image/jpeg,image/webp" style="${field}" />
        <label style="${label}">Nombre</label>
        <input id="tr-title" maxlength="120" value="${esc(trophy.title)}" style="${field}" />
        <label style="${label}">Descripción</label>
        <textarea id="tr-desc" maxlength="500" rows="2" style="${field}">${esc(trophy.description)}</textarea>
        ${isVip ? `<label style="display:flex;gap:8px;align-items:center;justify-content:flex-start;font-size:13px;text-align:left">
          <input id="tr-all" type="checkbox" checked /> Aplicar a todos los trofeos de este nivel VIP (también a los que lo ganen después)</label>` : ""}`,
      showCancelButton: true,
      confirmButtonText: "Guardar",
      cancelButtonText: "Cancelar",
      focusConfirm: false,
      didOpen: () => {
        const input = document.getElementById("tr-img");
        input?.addEventListener("change", () => {
          const f = input.files?.[0];
          if (f) document.getElementById("tr-prev").src = URL.createObjectURL(f);
        });
      },
      preConfirm: () => {
        const title = document.getElementById("tr-title").value.trim();
        if (!title) {
          Swal.showValidationMessage("Poné un nombre");
          return false;
        }
        const file = document.getElementById("tr-img").files?.[0] || null;
        if (file && file.size > 5 * 1024 * 1024) {
          Swal.showValidationMessage("La imagen pesa más de 5 MB");
          return false;
        }
        return {
          title,
          description: document.getElementById("tr-desc").value.trim(),
          file,
          all: isVip && document.getElementById("tr-all")?.checked,
        };
      },
    });
    if (!value) return;
    const formData = new FormData();
    formData.append("title", value.title);
    formData.append("description", value.description);
    if (value.file) formData.append("image", value.file);
    if (isVip) formData.append("applyToTier", value.all ? "true" : "false");
    try {
      const res = await dispatch(updateTrophy(trophy.id, formData));
      await reloadTrophies();
      Swal.fire({
        ...swalThemeConfig,
        icon: "success",
        title: res?.updated > 1 ? `Trofeo actualizado en ${res.updated} perfiles` : "Trofeo actualizado",
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (e) {
      Swal.fire({ ...swalThemeConfig, icon: "error", title: "No se pudo guardar", text: e?.response?.data?.message || "" });
    }
  };

  const removeTrophy = async (trophy) => {
    const { isConfirmed } = await Swal.fire({
      ...swalThemeConfig,
      icon: "warning",
      title: "¿Quitar este trofeo?",
      text: `Se borra "${trophy.title}" del perfil de ${user.nick}.`,
      showCancelButton: true,
      confirmButtonText: "Quitar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#b91c1c",
    });
    if (!isConfirmed) return;
    try {
      await dispatch(deleteTrophy(trophy.id));
      await reloadTrophies();
    } catch (e) {
      Swal.fire({ ...swalThemeConfig, icon: "error", title: "No se pudo quitar", text: e?.response?.data?.message || "" });
    }
  };

  // Cache-bust with lastSeen (refreshed on every navigation) so an avatar edit shows up right
  // away instead of the browser serving the old bytes forever from this unversioned URL.
  const avatarSrc = user?.id
    ? `${API_URL}/user/${user.id}/avatar-image?v=${user.lastSeen ? new Date(user.lastSeen).getTime() : 0}`
    : null;
  // Marco y avatar navideño puestos (ver utils/cosmetics y "Mis cosméticos").
  const equipped = useEquippedCosmetics(user?.id);

  useEffect(() => {
    if (user) {
      setFormData({
        nick: user.nick || "",
        email: user.email || "",
        age: user.age || "",
        description: user.description || "",
        country: user.country || "",
        image: user.image || "",
      });
    }
  }, [user]);

  if (isPublic && viewStatus === "loading") {
    return (
      <div className="w-full max-w-4xl mx-auto p-8 text-center my-16 pt-20 md:pt-24">
        <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
      </div>
    );
  }

  if (isPublic && viewStatus === "not-found") {
    return (
      <div className="w-full max-w-lg mx-auto p-8 text-center my-16 pt-20 md:pt-24">
        <span className="material-symbols-outlined text-6xl text-on-surface-variant mb-4 block">person_search</span>
        <h2 className="font-headline-md text-headline-md text-white mb-3">Usuario Inexistente</h2>
        <p className="text-on-surface-variant mb-6">
          El nick <strong className="text-white">{userNick}</strong> no corresponde a ningún jugador registrado en RoyalGames.
        </p>
        <button
          onClick={() => navigate("/")}
          className="px-6 py-2.5 rounded-lg gold-gradient text-[#0A0A0F] font-bold uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all"
        >
          Ir al Lobby
        </button>
      </div>
    );
  }

  if (viewStatus === "ready" && user?.banned) {
    return (
      <div className="w-full max-w-lg mx-auto p-8 text-center my-16 pt-20 md:pt-24">
        <span className="material-symbols-outlined text-6xl text-error mb-4 block">block</span>
        <h2 className="font-headline-md text-headline-md text-white mb-3">Usuario Baneado</h2>
        <p className="text-on-surface-variant mb-6">
          {isOwnProfile
            ? "Tu cuenta fue suspendida. Si creés que es un error, contactá a soporte."
            : <>La cuenta <strong className="text-white">{capitalize(user.nick)}</strong> fue suspendida por incumplir las normas de la plataforma.</>}
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => navigate("/")}
            className="px-6 py-2.5 rounded-lg gold-gradient text-[#0A0A0F] font-bold uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all"
          >
            Ir al Lobby
          </button>
          {isOwnProfile && (
            <button
              onClick={() => navigate("/contacto")}
              className="px-6 py-2.5 rounded-lg border border-outline-variant/30 text-on-surface font-bold uppercase tracking-wider hover:bg-surface-variant/20 transition-all"
            >
              Contactar Soporte
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!user || (isPublic && !user?.id)) {
    return (
      <div className="w-full max-w-4xl mx-auto p-8 text-center my-16 pt-20 md:pt-24">
        <h2 className="text-2xl font-bold text-error mb-4">
          {isPublic ? "Usuario Inexistente" : "Debes iniciar sesión para ver tu perfil."}
        </h2>
        <button
          onClick={() => navigate("/")}
          className="px-6 py-2.5 rounded-lg gold-gradient text-[#0A0A0F] font-bold uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all"
        >
          Ir al Lobby
        </button>
      </div>
    );
  }


  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleUpdate = (e) => {
    e.preventDefault();
    if (!user || !user.id || !isOwnProfile) {
      return;
    }
    dispatch(updateUserProfile(user.id, formData));
    setIsSettingsOpen(false);
    Swal.fire({
      icon: "success",
      title: "¡Perfil Actualizado!",
      text: "Tus datos se han guardado con éxito.",
      confirmButtonColor: "#C9A84C",
    });
  };

  const handlePasswordInputChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm({ ...passwordForm, [name]: value });
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    if (passwordForm.newPassword.length < 6) {
      Swal.fire({ title: "Contraseña muy corta", text: "Debe tener al menos 6 caracteres.", icon: "warning", ...swalThemeConfig });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      Swal.fire({ title: "Las contraseñas no coinciden", icon: "warning", ...swalThemeConfig });
      return;
    }
    setIsChangingPassword(true);
    try {
      await axios.patch(`${API_URL}/users/${user.id}/password`, {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      Swal.fire({ icon: "success", title: "¡Contraseña actualizada!", confirmButtonColor: "#C9A84C" });
    } catch (error) {
      Swal.fire({
        title: "No se pudo cambiar la contraseña",
        text: error.response?.data?.message || "Verificá tu contraseña actual e inténtalo de nuevo.",
        icon: "error",
        ...swalThemeConfig,
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleSendFriendRequest = async () => {
    try {
      await dispatch(sendFriendRequest(user.nick, user.id));
    } catch (error) {
      Swal.fire({
        title: "No se pudo enviar la solicitud",
        text: error.response?.data?.message || "Inténtalo de nuevo más tarde.",
        icon: "error",
        ...swalThemeConfig,
      });
    }
  };

  const handleAcceptFriendRequest = async () => {
    if (!relationship?.friendshipId) return;
    try {
      await dispatch(acceptFriendRequest(relationship.friendshipId, user.id));
    } catch (error) {
      Swal.fire({ title: "Error", text: "No se pudo aceptar la solicitud.", icon: "error", ...swalThemeConfig });
    }
  };

  const handleRemoveFriend = async () => {
    if (!relationship?.friendshipId) return;
    const result = await Swal.fire({
      title: `¿Eliminar a ${capitalize(user.nick)} de tus amigos?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Eliminar",
      cancelButtonText: "Cancelar",
      ...swalThemeConfig,
    });
    if (!result.isConfirmed) return;
    try {
      await dispatch(removeFriend(relationship.friendshipId, user.id));
    } catch (error) {
      Swal.fire({ title: "Error", text: "No se pudo eliminar la amistad.", icon: "error", ...swalThemeConfig });
    }
  };

  const handleBlockToggle = async () => {
    const isBlocked = !!blockStatus?.blockedByMe;
    if (isBlocked) {
      try {
        await dispatch(unblockUser(user.id));
      } catch (error) {
        Swal.fire({ title: "Error", text: "No se pudo desbloquear al usuario.", icon: "error", ...swalThemeConfig });
      }
      return;
    }
    const result = await Swal.fire({
      title: `¿Bloquear a ${capitalize(user.nick)}?`,
      text: "No podrá enviarte mensajes ni solicitudes de amistad.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Bloquear",
      cancelButtonText: "Cancelar",
      ...swalThemeConfig,
    });
    if (!result.isConfirmed) return;
    try {
      await dispatch(blockUser(user.id));
    } catch (error) {
      Swal.fire({ title: "Error", text: "No se pudo bloquear al usuario.", icon: "error", ...swalThemeConfig });
    }
  };

  // Get user initials for premium avatar fallback
  const getInitials = (nickName) => {
    if (!nickName) return "RG";
    return nickName.slice(0, 2).toUpperCase();
  };

  const totalChips = user.chips || 0;
  const rankMeta = getRankMeta(user.rank);
  const classicBanner = user.role === "admin" ? bannerPerfilDorado : user.role === "mod" ? bannerPerfilVerde : bannerPerfil;
  // Fondo comprado en la tienda de fondos; mientras la tienda esta abierta se ve el que se esta mirando
  // (previewBackground: undefined = sin vista previa, null = el clasico)
  const shownBackground = isOwnProfile && previewBackground !== undefined
      ? previewBackground
      : isOwnProfile && appliedBackground !== undefined
        ? appliedBackground
        : user.profileBackground;
  const backgroundTheme = profileBackgroundTheme(shownBackground);
  const profileBanner = profileBackgroundImage(shownBackground) || classicBanner;
  const roleInsignia = user.role === "admin" ? insigniaAdmin : user.role === "mod" ? insigniaMod : null;
  // El progreso (en dólares) es privado: solo se ve en el perfil propio.
  const nextRank = rankStatus?.nextRank ? RANK_META[rankStatus.nextRank] : null;
  const rankProgressPercentage = rankStatus?.nextThreshold
    ? Math.min(Math.round((rankStatus.points / rankStatus.nextThreshold) * 100), 100)
    : 100;
  const rankBonusPercent = RANK_BONUS_PERCENT[user.rank] || 0;

  const showRankBenefits = () => navigate("/rangos");

  // Get formatted member since date
  const getMemberSince = (createdAt) => {
    if (!createdAt) return "Miembro desde 2023";
    try {
      const date = new Date(createdAt);
      if (isNaN(date.getTime())) return "Miembro desde 2023";
      const monthNames = [
        "Ene", "Feb", "Mar", "Abr", "May", "Jun",
        "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"
      ];
      return `Miembro desde ${monthNames[date.getMonth()]} ${date.getFullYear()}`;
    } catch (e) {
      return "Miembro desde 2023";
    }
  };

  const countryLabel = user.country
    ? countryOptions.find((c) => c.value === user.country)?.label || user.country
    : null;
  const bioMeta = [user.age ? `${user.age} años` : null, countryLabel].filter(Boolean).join(" · ");

  const isBlocked = !!blockStatus?.blockedByMe;

  return (
    <main className="flex-grow p-6 md:p-margin-desktop max-w-container-max mx-auto w-full select-none text-on-surface pt-20 md:pt-24">
      {/* Profile Header */}
      <section className="relative mb-10">
        <div className="absolute inset-0 royal-gold-gradient opacity-5 blur-[100px] rounded-full -z-10 h-64 w-64 translate-x-1/2"></div>

        <div className="flex flex-col lg:flex-row-reverse gap-8 items-start">

          {/* Banner + Avatar + Identity */}
          <div className="flex-1 min-w-0 w-full relative rounded-2xl overflow-hidden border-2 border-[#a78bfa]/50 aspect-[16/9] shadow-[0_0_30px_rgba(139,92,246,0.35)]">
            <img src={profileBanner} alt="" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/30 to-black/75"></div>

            {/* Status badge + settings gear */}
            <div className="absolute top-2 right-2 sm:top-4 sm:right-4 flex items-center gap-2 sm:gap-3 z-10">
              {(() => {
                // Own profile: currentUser in Redux isn't live-updated by the background heartbeat,
                // so lastSeen/currentActivity there can lag — but viewing your own profile right now
                // is itself proof you're online, so skip the staleness check entirely in that case.
                const isOnline = isOwnProfile || (user.lastSeen && Date.now() - new Date(user.lastSeen).getTime() < 5 * 60 * 1000);
                const activeGame = isOnline && !isOwnProfile ? getGameByPlayPath(user.currentActivity) : null;
                return (
                  <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-black/50 backdrop-blur-sm border border-white/10 text-[0.625rem] sm:text-[0.6875rem] font-bold whitespace-nowrap">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isOnline ? "bg-green-500 animate-pulse" : "bg-gray-500"}`} />
                    <span className={isOnline ? (activeGame ? "text-primary" : "text-green-500") : "text-on-surface-variant"}>
                      {activeGame ? `Jugando a ${activeGame.name}` : isOnline ? "Conectado" : "Desconectado"}
                    </span>
                  </div>
                );
              })()}
              {isOwnProfile && (
                <button
                  type="button"
                  onClick={() => setIsFondosOpen(true)}
                  title="Cambiar fondo"
                  className="h-8 sm:h-10 px-3 sm:px-4 rounded-full bg-gradient-to-b from-[#a855f7] to-[#6d28d9] border-2 border-[#ffd84a] text-white font-black text-[0.6875rem] sm:text-sm tracking-wide flex items-center gap-1.5 hover:scale-105 active:scale-95 transition-transform cursor-pointer flex-shrink-0 shadow-[0_0_12px_rgba(168,85,247,0.6)]"
                >
                  <span className="material-symbols-outlined text-[16px] sm:text-[18px]">wallpaper</span>
                  FONDOS
                </button>
              )}
              {isOwnProfile && (
                <button
                  type="button"
                  onClick={() => setIsCosmeticsOpen(true)}
                  title="Marcos, avatares e insignias"
                  className="h-8 sm:h-10 px-3 sm:px-4 rounded-full bg-gradient-to-b from-[#e11d48] to-[#15803d] border-2 border-[#ffd84a] text-white font-black text-[0.6875rem] sm:text-sm tracking-wide flex items-center gap-1.5 hover:scale-105 active:scale-95 transition-transform cursor-pointer flex-shrink-0 shadow-[0_0_12px_rgba(225,29,72,0.6)]"
                >
                  <span className="material-symbols-outlined text-[16px] sm:text-[18px]">auto_awesome</span>
                  COSMÉTICOS
                </button>
              )}
              {isOwnProfile && (
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  title="Configuración de Perfil"
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/50 backdrop-blur-sm border border-white/10 flex items-center justify-center text-on-surface-variant hover:text-primary hover:border-primary/40 transition-all cursor-pointer flex-shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px] sm:text-[20px]">settings</span>
                </button>
              )} 
            </div>

            {/* Fondo comprado: marco para el avatar (el clasico ya lo trae dibujado), en el mismo lugar */}
            {backgroundTheme && (
              <div
                className="absolute aspect-square rounded-2xl pointer-events-none"
                style={{
                  left: "21%",
                  bottom: "27.5%",
                  width: "24.5%",
                  transform: "translateX(-50%)",
                  background: "radial-gradient(circle at 50% 35%, rgba(255,255,255,0.18), rgba(10,8,30,0.55) 70%)",
                  backdropFilter: "blur(3px)",
                  border: `3px solid ${backgroundTheme.frame}`,
                  boxShadow: `0 0 18px ${backgroundTheme.glow}, inset 0 0 16px ${backgroundTheme.glow}`,
                }}
              >
                <div className="absolute inset-[6%] rounded-xl border border-white/25" />
              </div>
            )}

            {/* Avatar / Photo, positioned inside the banner's frame */}
            <div
              className="absolute group"
              style={{ left: "21%", bottom: "30.1%", width: "20.9%", transform: "translateX(-50%)" }}
            >
              <div
                className="relative aspect-square w-full flex items-center justify-center bg-transparent overflow-visible"
              >
                {/* Con o sin marco el avatar se ve igual: entero, del tamaño de la caja y sobre el fondo del
                    perfil. El marco solo se dibuja alrededor (antes, con marco, se recortaba con object-cover
                    sobre un cuadrado oscuro: parecía un zoom y tapaba el fondo). */}
                <div className="w-full h-full">
                  <AvatarImg
                    alt="Avatar de Usuario"
                    className="w-full h-full object-contain object-bottom"
                    src={avatarSrcWith(equipped, avatarSrc || user.image || null)}
                    fallback={
                      <div className="w-full h-full rounded-full royal-gold-gradient flex items-center justify-center text-surface-container-lowest text-2xl sm:text-4xl font-bold">
                        {getInitials(user.nick)}
                      </div>
                    }
                  />
                </div>
                <CosmeticFrame equipped={equipped} />
                {isOwnProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      Swal.fire({
                        title: "Cambiar Foto de Perfil",
                        input: "text",
                        inputLabel: "Pega la URL de tu nueva imagen de perfil:",
                        inputValue: formData.image,
                        showCancelButton: true,
                        confirmButtonColor: "#C9A84C",
                        confirmButtonText: "Guardar",
                        cancelButtonText: "Cancelar",
                        inputValidator: (value) => {
                          if (!value) {
                            return "¡Debes escribir una URL!";
                          }
                        }
                      }).then((result) => {
                        if (result.isConfirmed) {
                          const updatedData = { ...formData, image: result.value };
                          setFormData(updatedData);
                          dispatch(updateUserProfile(user.id, updatedData));
                          Swal.fire({
                            icon: "success",
                            title: "¡Imagen actualizada!",
                            confirmButtonColor: "#C9A84C",
                          });
                        }
                      });
                    }}
                    className="absolute bottom-0 right-0 bg-surface-container-highest border border-outline-variant w-6 h-6 sm:w-9 sm:h-9 rounded-full flex items-center justify-center hover:bg-primary hover:text-surface-container-lowest transition-all group-hover:scale-110 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[12px] sm:text-[16px]">edit</span>
                  </button>
                )}
              </div>
            </div>

            {/* Identity + Bio */}
            <div className="keep-dark absolute inset-y-0 flex flex-col justify-center gap-1 sm:gap-2 text-left" style={{ left: "37%", right: "4%" }}>
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-headline-sm sm:font-headline-md text-headline-sm sm:text-headline-md text-white truncate">{capitalize(user.nick)}</h1>
                {roleInsignia && (
                  <div className="flex-shrink-0">
                    <img
                      src={roleInsignia}
                      alt={user.role === "admin" ? "Admin" : "Mod"}
                      className="h-10 sm:h-16 w-auto object-contain drop-shadow-[0_0_10px_rgba(255,200,60,0.55)]"
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 bg-black/50 backdrop-blur-sm border border-white/10 rounded-full px-2.5 sm:px-3 py-1 sm:py-1.5 w-fit">
                <RankBadge tier={user.rank} size="sm" />
                <span className="hidden sm:inline text-on-surface-variant font-body-sm text-body-sm">
                  {getMemberSince(user.createdAt || user.created_at || user.created)}
                </span>
                <span className="text-on-surface-variant font-body-sm text-body-sm flex items-center gap-1">
                  <img src={chipsIcon} alt="Fichas" className="w-4 h-4" />
                  {new Intl.NumberFormat('es-ES').format(totalChips)}
                </span>
              </div>

              {(user.description || isOwnProfile) && (
                <div className="hidden md:block mt-1 max-w-xl w-full rounded-xl px-4 py-3 text-left bg-[#0a0b18]/70 backdrop-blur-sm border border-[#22d3ee]/40 shadow-[0_0_14px_rgba(34,211,238,0.2)]">
                  {bioMeta && (
                    <p className="text-[#67e8f9] text-[0.625rem] font-bold uppercase tracking-wider mb-1">{bioMeta}</p>
                  )}
                  <p className="text-on-surface text-xs leading-relaxed whitespace-pre-line line-clamp-3">
                    {user.description
                      ? `${user.description}`
                      : "Este usuario todavía no escribió una biografía. Podés agregar la tuya desde Configuración."}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Action Panel */}
          <div className="w-full lg:w-64 flex-shrink-0">
            {isOwnProfile ? (
              <div className="rounded-xl overflow-hidden border border-[#a78bfa]/40 bg-gradient-to-b from-[#1b1840] to-[#0d0f1f] shadow-[0_0_22px_rgba(139,92,246,0.22)]">
                <h4 className="font-headline-sm text-headline-sm px-6 pt-5 pb-3 text-transparent bg-clip-text bg-gradient-to-r from-[#ffe08f] via-[#f9a8d4] to-[#7dd3fc]">Accesos Rápidos</h4>
                <div className="flex flex-col">
                  {[
                    { label: "Mis Amigos", icon: "group", to: "/amigos", color: "#a855f7" },
                    { label: "Mis Mensajes", icon: "forum", to: "/mensajes", color: "#2dd4bf" },
                    { label: "Comprar Fichas", icon: "paid", to: "/chips", color: "#4caf7d" },
                    { label: "Cambiar Avatar", icon: "face_retouching_natural", to: "/royalstore", color: "#e05252" },
                    { label: "Ayuda", icon: "support_agent", to: "/ayuda", color: "#c9a84c" },
                    ...(user.role === "admin" || user.role === "mod"
                      ? [{ label: "Panel de Administración", icon: "admin_panel_settings", to: "/admin/dashboard", color: "#4f8fe0" }]
                      : []),
                  ].map((item) => (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => navigate(item.to)}
                      className="flex items-center gap-3 px-5 py-2.5 text-left bg-transparent border-0 border-t border-white/5 first:border-t-0 hover:bg-white/5 transition-colors cursor-pointer text-on-surface hover:text-white"
                    >
                      <span
                        className="w-8 h-8 rounded-lg inline-flex items-center justify-center flex-shrink-0"
                        style={{ background: `${item.color}2e`, boxShadow: `inset 0 0 0 1px ${item.color}66` }}
                      >
                        <span className="material-symbols-outlined text-[18px]" style={{ color: item.color, fontVariationSettings: "'FILL' 1" }}>{item.icon}</span>
                      </span>
                      <span className="font-label-lg text-label-lg">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              currentUser?.id && (
                <div className="rounded-xl overflow-hidden border border-[#ec4899]/40 bg-gradient-to-b from-[#2a1233] to-[#0d0f1f] shadow-[0_0_22px_rgba(236,72,153,0.2)]">
                  <h4 className="font-headline-sm text-headline-sm px-6 pt-5 pb-3 text-transparent bg-clip-text bg-gradient-to-r from-[#f9a8d4] to-[#c4b5fd]">Acciones</h4>
                  <div className="flex flex-col">
                    <button
                      type="button"
                      onClick={showRankBenefits}
                      className="flex items-center gap-3 px-6 py-3 text-left bg-transparent border-0 border-t border-outline-variant/10 first:border-t-0 hover:bg-white/5 transition-colors cursor-pointer text-on-surface"
                    >
                      <span className="material-symbols-outlined text-[20px] text-amber-300" style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
                      <span className="font-label-lg text-label-lg">Ver Puntuación</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/mensajes/${user.nick}`)}
                      className="flex items-center gap-3 px-6 py-3 text-left bg-transparent border-0 border-t border-outline-variant/10 hover:bg-white/5 transition-colors cursor-pointer text-on-surface"
                    >
                      <span className="material-symbols-outlined text-[20px] text-[#2dd4bf]" style={{ fontVariationSettings: "'FILL' 1" }}>forum</span>
                      <span className="font-label-lg text-label-lg">Enviar Mensaje</span>
                    </button>

                    {relationship?.status === "friends" && (
                      <button
                        type="button"
                        onClick={handleRemoveFriend}
                        className="flex items-center gap-3 px-6 py-3 text-left bg-transparent border-0 border-t border-outline-variant/10 hover:bg-white/5 transition-colors cursor-pointer text-primary"
                      >
                        <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>how_to_reg</span>
                        <span className="font-label-lg text-label-lg">Amigos</span>
                      </button>
                    )}
                    {relationship?.status === "pending-sent" && (
                      <button
                        type="button"
                        disabled
                        className="flex items-center gap-3 px-6 py-3 text-left bg-transparent border-0 border-t border-outline-variant/10 cursor-default text-on-surface-variant opacity-70"
                      >
                        <span className="material-symbols-outlined text-[20px]">hourglass_top</span>
                        <span className="font-label-lg text-label-lg">Solicitud Enviada</span>
                      </button>
                    )}
                    {relationship?.status === "pending-received" && (
                      <button
                        type="button"
                        onClick={handleAcceptFriendRequest}
                        className="flex items-center gap-3 px-6 py-3 text-left bg-transparent border-0 border-t border-outline-variant/10 hover:bg-white/5 transition-colors cursor-pointer text-primary"
                      >
                        <span className="material-symbols-outlined text-[20px]">person_add</span>
                        <span className="font-label-lg text-label-lg">Aceptar Solicitud</span>
                      </button>
                    )}
                    {(!relationship || relationship.status === "none") && (
                      <button
                        type="button"
                        onClick={handleSendFriendRequest}
                        className="flex items-center gap-3 px-6 py-3 text-left bg-transparent border-0 border-t border-outline-variant/10 hover:bg-white/5 transition-colors cursor-pointer text-on-surface"
                      >
                        <span className="material-symbols-outlined text-[20px] text-[#a855f7]" style={{ fontVariationSettings: "'FILL' 1" }}>person_add</span>
                        <span className="font-label-lg text-label-lg">Añadir como Amigo</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleBlockToggle}
                      className="flex items-center gap-3 px-6 py-3 text-left bg-transparent border-0 border-t border-outline-variant/10 hover:bg-white/5 transition-colors cursor-pointer text-error"
                    >
                      <span className="material-symbols-outlined text-[20px]">{isBlocked ? "how_to_reg" : "block"}</span>
                      <span className="font-label-lg text-label-lg">{isBlocked ? "Desbloquear Usuario" : "Bloquear Usuario"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => reportUser({ userId: user.id, nick: capitalize(user.nick), context: "Perfil" })}
                      className="flex items-center gap-3 px-6 py-3 text-left bg-transparent border-0 border-t border-outline-variant/10 hover:bg-white/5 transition-colors cursor-pointer text-error"
                    >
                      <span className="material-symbols-outlined text-[20px]">flag</span>
                      <span className="font-label-lg text-label-lg">Denunciar Usuario</span>
                    </button>
                  </div>
                </div>
              )
            )}

            {/* Rank Progress */}
            <div className="p-6 rounded-xl relative overflow-hidden group mt-6 border border-amber-400/40 bg-gradient-to-b from-[#2a2010] to-[#0d0f1f] shadow-[0_0_22px_rgba(245,158,11,0.2)]">
              <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-gradient-to-br from-[#f59e0b] to-[#ec4899] opacity-25 rounded-full blur-2xl group-hover:opacity-40 transition-opacity"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-label-md text-label-md text-amber-300 uppercase font-bold tracking-wider">Rango Actual</span>
                  <RankBadge tier={user.rank} size="sm" />
                </div>
                {rankBonusPercent > 0 && (
                  <p className="text-sm font-bold text-green-400 mb-3">+{rankBonusPercent}% de fichas en cada compra</p>
                )}
                {isOwnProfile && rankStatus && (
                  <>
                    <span className="font-label-md text-label-md text-on-surface-variant uppercase mb-2 block">
                      {nextRank ? "Próximo Rango" : "Rango Máximo Alcanzado"}
                    </span>
                    <h4 className="font-headline-sm text-headline-sm text-white">{nextRank ? nextRank.label : rankMeta.label}</h4>
                    <div className="w-full bg-[#0a0b18] h-2.5 rounded-full mb-2 border border-white/5 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] via-[#ec4899] to-[#8b5cf6] shadow-[0_0_10px_rgba(236,72,153,0.6)]" style={{ width: `${rankProgressPercentage}%` }}></div>
                    </div>
                    <div className="flex justify-between font-label-md text-label-md">
                      <span className="text-on-surface-variant">
                        {formatUsd(rankStatus.points)}
                        {rankStatus.nextThreshold ? ` / ${formatUsd(rankStatus.nextThreshold)}` : ""}
                      </span>
                      <span className="text-[#f9a8d4] font-bold">{rankProgressPercentage}%</span>
                    </div>
                  </>
                )}
                <button
                  onClick={showRankBenefits}
                  className="w-full mt-6 py-3 border-0 rounded-lg font-label-lg text-label-lg text-white font-bold bg-gradient-to-r from-[#f59e0b] to-[#ec4899] hover:brightness-110 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_14px_rgba(236,72,153,0.4)]"
                >
                  <span className="material-symbols-outlined text-sm">workspace_premium</span>
                  Ver Sistema de Rangos
                </button>
              </div>
            </div>

            {/* Referral Code */}
            {isOwnProfile && user.referralCode && (
              <div className="p-6 rounded-xl relative overflow-hidden mt-6 border border-emerald-400/40 bg-gradient-to-b from-[#0f2a24] to-[#0d0f1f] shadow-[0_0_22px_rgba(16,185,129,0.2)]">
                <h4 className="font-headline-sm text-headline-sm text-white mb-1 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[22px] text-emerald-300" style={{ fontVariationSettings: "'FILL' 1" }}>redeem</span>
                  Referí Amigos
                </h4>
                <p className="text-on-surface-variant text-xs mb-4">
                  Compartí tu código: si alguien se registra con él, recibe 1.000.000 de fichas de regalo.
                </p>
                <div className="flex items-center justify-between gap-2 bg-[#0a0b18] border border-dashed border-emerald-400/50 rounded-lg px-4 py-3 mb-3">
                  <span className="font-black text-emerald-300 tracking-widest">{user.referralCode}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(user.referralCode);
                      Swal.fire({ icon: "success", title: "¡Código copiado!", confirmButtonColor: "#C9A84C", timer: 1500, showConfirmButton: false });
                    }}
                    className="text-emerald-300/70 hover:text-emerald-200 transition-colors cursor-pointer bg-transparent border-0"
                    title="Copiar código"
                  >
                    <span className="material-symbols-outlined text-[18px]">content_copy</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/?ref=${user.referralCode}`);
                    Swal.fire({ icon: "success", title: "¡Enlace copiado!", confirmButtonColor: "#C9A84C", timer: 1500, showConfirmButton: false });
                  }}
                  className="w-full py-2.5 rounded-lg border-0 text-white font-bold font-label-lg text-label-lg bg-gradient-to-r from-[#10b981] to-[#06b6d4] hover:brightness-110 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_14px_rgba(16,185,129,0.4)]"
                >
                  <span className="material-symbols-outlined text-sm">link</span>
                  Copiar Enlace de Invitación
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Bio: shown below the banner on small screens, where there's no room to overlay it */}
        {(user.description || isOwnProfile) && (
          <div className="md:hidden mt-4 rounded-xl px-5 py-4 text-left bg-gradient-to-b from-[#0c2233] to-[#0d0f1f] border border-[#22d3ee]/40">
            {bioMeta && (
              <p className="text-[#67e8f9] text-xs font-bold uppercase tracking-wider mb-1">{bioMeta}</p>
            )}
            <p className="text-on-surface text-sm leading-relaxed whitespace-pre-line">
              {user.description
                ? `${user.description}`
                : "Este usuario todavía no escribió una biografía. Podés agregar la tuya desde Configuración."}
            </p>
          </div>
        )}
      </section>

      {/* Trofeos de torneo — solo se muestra si hay alguno, o si es tu propio perfil (para que
          sepas que existe el espacio aunque todavía no ganaste ninguno). Mismo criterio que la
          bio de arriba. */}
      {commemorativeBadges.length > 0 && (
        <section className="mb-10 text-left">
          <h2 className="font-headline-sm text-headline-sm mb-4 flex items-center gap-2">
            <span className="w-9 h-9 rounded-xl inline-flex items-center justify-center material-symbols-outlined text-[20px] text-white bg-gradient-to-br from-[#dc2626] to-[#facc15] shadow-[0_0_14px_rgba(250,204,21,0.5)]" style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ffe08f] via-[#fca5a5] to-[#86efac]">Insignias conmemorativas</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {commemorativeBadges.map((badge) => (
              <div
                key={badge.id}
                title={badge.description || badge.title}
                className="relative rounded-xl p-4 flex items-center gap-4 border border-amber-300/50 bg-gradient-to-br from-[#3a1d10]/80 via-[#1a1426] to-[#0d0f1f] shadow-[0_0_18px_rgba(250,204,21,0.18)]"
              >
                {canManageTrophies && (
                  <button
                    type="button"
                    onClick={() => removeTrophy(badge)}
                    title="Quitar insignia"
                    aria-label="Quitar insignia"
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/60 border border-red-400/60 text-red-300 hover:bg-red-600 hover:text-white flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                )}
                <BadgeImage
                  badgeKey={badge.badgeKey}
                  src={badge.imageUrl}
                  alt={badge.title}
                  className="w-20 h-20 shrink-0 object-contain drop-shadow-[0_0_12px_rgba(250,204,21,0.4)]"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white leading-tight">
                    {badge.title} <span className="text-amber-300">{formatSerial(badge.serial)}</span>
                  </p>
                  <p className="text-xs text-on-surface-variant mt-1">Recibida el {formatBadgeDate(badge.createdAt)}</p>
                  {badge.holders > 0 && (
                    <p className="text-xs text-amber-200/80 mt-0.5">
                      {badge.holders === 1 ? "Solo 1 jugador la tiene" : `${badge.holders.toLocaleString("es-AR")} jugadores la tienen`}
                    </p>
                  )}
                  <p className="text-[11px] text-white/50 mt-1 italic">No se puede conseguir nunca más</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {(regularTrophies.length > 0 || isOwnProfile) && (
        <section className="mb-10 text-left">
          <h2 className="font-headline-sm text-headline-sm mb-4 flex items-center gap-2">
            <span className="w-9 h-9 rounded-xl inline-flex items-center justify-center material-symbols-outlined text-[20px] text-white bg-gradient-to-br from-[#facc15] to-[#f59e0b] shadow-[0_0_14px_rgba(250,204,21,0.5)]" style={{ fontVariationSettings: "'FILL' 1" }}>military_tech</span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ffe08f] via-[#f9a8d4] to-[#7dd3fc]">Trofeos</span>
          </h2>
          {regularTrophies.length === 0 ? (
            <div className="rounded-xl p-6 text-center border border-dashed border-amber-400/40 bg-gradient-to-b from-[#2a2010]/60 to-[#0d0f1f]">
              <p className="text-on-surface-variant text-sm">
                Todavía no ganaste ningún trofeo. Ganá un torneo y tu premio va a aparecer acá.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {regularTrophies.map((trophy) => (
                <div
                  key={trophy.id}
                  title={trophy.description || trophy.title}
                  className="relative rounded-xl p-3 flex flex-col items-center gap-2 border border-amber-400/30 bg-gradient-to-b from-[#2a2010]/70 to-[#0d0f1f] hover:border-amber-300 hover:shadow-[0_0_18px_rgba(250,204,21,0.35)] transition-all"
                >
                  {canManageTrophies && (
                    <div className="absolute top-1.5 right-1.5 flex gap-1 z-[1]">
                      <button
                        type="button"
                        onClick={() => editTrophy(trophy)}
                        title="Editar trofeo"
                        aria-label="Editar trofeo"
                        className="w-7 h-7 rounded-full bg-black/60 border border-amber-400/60 text-amber-200 hover:bg-amber-500 hover:text-black flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTrophy(trophy)}
                        title="Quitar trofeo"
                        aria-label="Quitar trofeo"
                        className="w-7 h-7 rounded-full bg-black/60 border border-red-400/60 text-red-300 hover:bg-red-600 hover:text-white flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </div>
                  )}
                  <img
                    src={resolveAssetUrl(trophy.imageUrl)}
                    alt={trophy.title}
                    className="w-full aspect-square object-contain"
                    onError={(e) => {
                      // imagen que no existe (ej. trofeos VIP sin arte todavia): copa dorada en su lugar
                      if (e.currentTarget.dataset.fallback) return;
                      e.currentTarget.dataset.fallback = "1";
                      e.currentTarget.src = TROPHY_FALLBACK;
                    }}
                  />
                  <p className="text-xs font-bold text-white text-center leading-tight">{trophy.title}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {isSettingsOpen && isOwnProfile && (
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          onClick={() => setIsSettingsOpen(false)}
        >
          <div
            className="glass-card rounded-xl p-8 shadow-2xl relative max-w-2xl w-full max-h-[85vh] overflow-y-auto border border-[#1A1A26]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-headline-sm text-headline-sm text-white font-bold">Configuración de Perfil</h3>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-variant/40 transition-all cursor-pointer bg-transparent border-0"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleUpdate} className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
              <div className="space-y-2">
                <label className="font-label-md text-label-md text-on-surface-variant block uppercase tracking-wider">Nombre de Usuario</label>
                <input
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface input-glow font-body-md text-sm"
                  type="text"
                  name="nick"
                  value={formData.nick}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="font-label-md text-label-md text-on-surface-variant block uppercase tracking-wider">Correo Electrónico</label>
                <input
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface input-glow font-body-md text-sm"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="font-label-md text-label-md text-on-surface-variant block uppercase tracking-wider">Edad</label>
                <input
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface input-glow font-body-md text-sm"
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleInputChange}
                />
              </div>

              <div className="space-y-2">
                <label className="font-label-md text-label-md text-on-surface-variant block uppercase tracking-wider">País</label>
                <select
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface input-glow font-body-md text-sm"
                  name="country"
                  value={formData.country}
                  onChange={handleInputChange}
                >
                  <option value="">Selecciona un país</option>
                  {countryOptions.map((country) => (
                    <option key={country.value} value={country.value}>
                      {country.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="font-label-md text-label-md text-on-surface-variant block uppercase tracking-wider">URL de Imagen de Avatar</label>
                <input
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface input-glow font-body-md text-sm"
                  type="text"
                  name="image"
                  value={formData.image}
                  onChange={handleInputChange}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="font-label-md text-label-md text-on-surface-variant block uppercase tracking-wider">Descripción</label>
                <textarea
                  rows="3"
                  className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface input-glow font-body-md text-sm resize-none"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                />
              </div>

              <div className="md:col-span-2 pt-4 flex justify-end gap-4">
                <button
                  onClick={() => {
                    if (user) {
                      setFormData({
                        nick: user.nick || "",
                        email: user.email || "",
                        age: user.age || "",
                        description: user.description || "",
                        country: user.country || "",
                        image: user.image || "",
                      });
                    }
                    setIsSettingsOpen(false);
                  }}
                  className="px-6 py-3 border border-outline-variant/30 rounded-lg font-label-lg text-label-lg hover:bg-surface-variant/50 transition-all text-on-surface cursor-pointer bg-transparent"
                  type="button"
                >
                  Descartar Cambios
                </button>
                <button
                  className="royal-gold-gradient text-surface-container-lowest px-8 py-3 rounded-lg font-bold font-label-lg text-label-lg hover:brightness-110 active:scale-95 transition-all gold-glow cursor-pointer border-0"
                  type="submit"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>

            <div className="mt-8 pt-6 border-t border-outline-variant/10">
              <h4 className="font-headline-sm text-headline-sm text-white font-bold mb-4">Cambiar Contraseña</h4>
              <form onSubmit={handleChangePassword} className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                <div className="space-y-2">
                  <label className="font-label-md text-label-md text-on-surface-variant block uppercase tracking-wider">Contraseña Actual</label>
                  <input
                    className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface input-glow font-body-md text-sm"
                    type="password"
                    name="currentPassword"
                    value={passwordForm.currentPassword}
                    onChange={handlePasswordInputChange}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="font-label-md text-label-md text-on-surface-variant block uppercase tracking-wider">Nueva Contraseña</label>
                  <input
                    className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface input-glow font-body-md text-sm"
                    type="password"
                    name="newPassword"
                    value={passwordForm.newPassword}
                    onChange={handlePasswordInputChange}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="font-label-md text-label-md text-on-surface-variant block uppercase tracking-wider">Confirmar Nueva Contraseña</label>
                  <input
                    className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface input-glow font-body-md text-sm"
                    type="password"
                    name="confirmPassword"
                    value={passwordForm.confirmPassword}
                    onChange={handlePasswordInputChange}
                    required
                  />
                </div>
                <div className="md:col-span-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={isChangingPassword}
                    className="px-8 py-3 border border-primary/30 rounded-lg font-bold font-label-lg text-label-lg text-primary hover:bg-primary/10 transition-all cursor-pointer bg-transparent disabled:opacity-50"
                  >
                    {isChangingPassword ? "Guardando..." : "Cambiar Contraseña"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {isOwnProfile && (
        <CosmeticsModal
          open={isCosmeticsOpen}
          onClose={() => setIsCosmeticsOpen(false)}
          userId={user.id}
          avatarSrc={avatarSrc || user.image || null}
        />
      )}
      {isOwnProfile && (
        <FondosShop
          open={isFondosOpen}
          onClose={() => setIsFondosOpen(false)}
          classicImage={classicBanner}
          onPreview={setPreviewBackground}
          onApplied={setAppliedBackground}
        />
      )}
    </main>
  );
};

export default Perfil;
