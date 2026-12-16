import logo from '../../assets/LogoOficial.PNG';
import chips from '../../assets/chips.png';
import AvatarImg from '../Avatar/avatarImg';
import { CosmeticFrame, avatarSrcWith, useEquippedCosmetics } from '../../utils/cosmetics';
import { useSelector, useDispatch } from "react-redux";
import Login from "../Login/login";
import RegistroForm from "../Register/register";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/oauthContext";
import { logout } from "../../redux/actions";
import Swal from "sweetalert2";
import API_URL from "../../api/rutaApi";
import { formatChips, swalThemeConfig } from "../../utils/formatters";
import RankBadge from "../ui/RankBadge/rankBadge";
import { t } from "../../i18n/strings";
import { useXmasActive } from "../../utils/xmasTheme";
import SantaHat from "../Xmas/santaHat";
import SnowToggle from "../Xmas/snowToggle";

export default function Navbar() {
  const { currentUser } = useSelector((state) => state);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const auth = useAuth();
  // Tema navideño (16 dic a 6 ene): gorrito en el logo, guirnalda de luces y botón de la nieve.
  const xmas = useXmasActive();

  const handleLogOut = async () => {
    try {
      await auth.logOut();
      dispatch(logout());
      Swal.fire({
        title: t("nav.logoutOk"),
        icon: "success",
        ...swalThemeConfig,
      }).then(() => {
        window.location.href = '/';
      });
    } catch (error) {
      Swal.fire({
        title: "Error",
        text: t("nav.logoutError"),
        icon: "error",
        ...swalThemeConfig,
      });
    }
  };

  const formattedChips = formatChips(currentUser?.chips);

  // The avatar bytes live behind a plain, unversioned URL — without a cache-buster the browser
  // (and even React, since the `src` string never changes) would keep showing the old image
  // forever after an edit. `lastSeen` already refreshes on every navigation (heartbeat effect
  // in App.jsx), so it doubles as a free "did anything change" signal here.
  // TEMPORAL: vuelto a avatar-image. El avatar-thumbnail que Unity genera hoy ancla el recorte
  // "pegado abajo" del lienzo asumiendo que la captura es solo de pecho para arriba — desde que
  // la cámara captura el cuerpo completo, eso ancla el cuadrado en las piernas, no en la cabeza.
  // Volver a activar avatar-thumbnail recién cuando ExtractTopSquareThumbnail esté arreglado
  // (ver SaveAvatarButton.cs) Y cada usuario haya vuelto a guardar su avatar en el RoyalStore.
  const avatarSrc = currentUser?.id
    ? `${API_URL}/user/${currentUser.id}/avatar-image?v=${currentUser.lastSeen ? new Date(currentUser.lastSeen).getTime() : 0}`
    : "https://lh3.googleusercontent.com/aida-public/AB6AXuCpCcNDDLhupT0iOwy1efwVKGf6ATUKCy6U7q50kyjk86DZ0ESSWDYB3IrG_VbQ2nLajCDmLvXOct59w89ERq7kJydta4x2rtj18hF3ffoEPNHFxRiAJHXOp4-joRLAss2GIpXRWXEpfCcn17eLUjcdKtMQDo4p-lNCzppHIIyPmM_WXToorkNt3NbXKLAfPkWDm4ln0gxkOhUv8fxWHOTdBFnPxsnTABAi2RPFBg9hCCwRzQGJ6YIBJ6Bvk8_pA9vPVUZpUJk60PQ";
  // Marco / avatar navideño puestos (ver utils/cosmetics). Con marco, el avatar pasa a cuadrado redondeado.
  const equipped = useEquippedCosmetics(currentUser?.id);

  return (
    <header className="hud-nav sticky top-0 z-50 h-20 flex items-center">
      <div className="relative grid grid-cols-[1fr_auto_1fr] items-center h-16 pl-0 pr-4 md:pr-margin-desktop w-full gap-2">
        {/* Left Section: Logo & Nav Links */}
        <div className="flex items-center gap-6 justify-self-start min-w-0">
          <Link to="/" className="flex items-center pl-4 md:pl-6">
            <span className="relative inline-flex">
              <img src={logo} className="h-12 md:h-14 w-auto object-contain" alt="RGAMES" />
              {xmas && <SantaHat className="xmas-logo-hat" />}
            </span>
          </Link>
           
          {currentUser?.id ? (
            <>
              <nav className="hidden lg:flex gap-6 items-center">
               
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `hud-link font-body-md text-body-md ${isActive ? "is-active" : ""}`
                  }
                >
                  {t("nav.inicio")}
                </NavLink>

                <NavLink
                  to="/juegos"
                  className={({ isActive }) =>
                    `hud-link font-body-md text-body-md ${isActive ? "is-active" : ""}`
                  }
                >
                  {t("nav.juegos")}
                </NavLink>

                <NavLink
                  to="/noticias"
                  className={({ isActive }) =>
                    `hud-link font-body-md text-body-md ${isActive ? "is-active" : ""}`
                  }
                >
                  {t("nav.noticias")}
                </NavLink>
              </nav>
            </>
          ) : (
            <>
              <nav className="hidden md:flex gap-6 items-center">
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `hud-link font-label-lg text-label-lg ${isActive ? "is-active" : ""}`
                  }
                >
                  {t("nav.inicio")}
                </NavLink>

                <NavLink
                  to="/juegos"
                  className={({ isActive }) =>
                    `hud-link font-label-lg text-label-lg ${isActive ? "is-active" : ""}`
                  }
                >
                  {t("nav.juegos")}
                </NavLink>

                <NavLink
                  to="/noticias"
                  className={({ isActive }) =>
                    `hud-link font-label-lg text-label-lg ${isActive ? "is-active" : ""}`
                  }
                >
                  {t("nav.noticias")}
                </NavLink>
              </nav>
            </>
          )}
        </div>

        {/* Center Section: User chip (avatar + nick/rank + fichas), centered on the whole bar */}
        <div className="flex items-center justify-self-center">
          {currentUser?.id && (
            <div className="relative hidden sm:block max-w-[18rem]">
            <div className="hud-chip-frame">
            <div className="hud-chip flex items-center gap-3 pl-2 pr-4 py-1 h-16">
              {/* Con marco, avatar de 40px y 4px más adentro. El marco se dibuja afuera del chip (abajo), porque
                  el clip-path del chip (esquinas cortadas) le recortaba la punta de arriba (gorro, estrella...). */}
              <div className={`relative flex-shrink-0 ${equipped?.frame ? "w-10 h-10 ml-1" : "w-12 h-12"}`}>
              <button
                type="button"
                onClick={() => navigate('/royalstore')}
                title={t("nav.cambiarAvatar")}
                className={`hud-avatar w-full h-full ${equipped?.frame ? "rounded-[20%]" : "rounded-full"} overflow-hidden flex-shrink-0 bg-surface-container-lowest transition-transform hover:scale-105 focus:outline-none cursor-pointer p-0`}
              >
                <AvatarImg
                  alt={t("nav.avatarAlt")}
                  className="w-full h-full object-cover object-top"
                  src={avatarSrcWith(equipped, avatarSrc)}
                  fallback={
                    <span className="w-full h-full royal-gold-gradient flex items-center justify-center text-surface-container-lowest font-bold text-sm">
                      {(currentUser?.nick || "RG").slice(0, 2).toUpperCase()}
                    </span>
                  }
                />
              </button>
              </div>
              <button
                type="button"
                onClick={() => navigate(currentUser.nick ? `/perfil/${currentUser.nick}` : '/perfil')}
                className="flex flex-col items-start min-w-0 flex-1 bg-transparent border-0 cursor-pointer p-0 text-left"
              >
                <span className="flex items-center gap-2 min-w-0 max-w-full">
                  <span className="text-on-surface font-bold text-base truncate">
                    {currentUser.nick ? currentUser.nick.charAt(0).toUpperCase() + currentUser.nick.slice(1) : t("nav.usuario")}
                  </span>
                  <RankBadge tier={currentUser.rank} size="md" />
                </span>
                <span id="nav-chips-target" className="flex items-center gap-1.5 text-primary text-sm font-bold tracking-wide mt-1">
                  <img src={chips} alt={t("nav.fichas")} className="w-4 h-4" />
                  {formattedChips}
                </span>
              </button>
            </div>
            </div>
            {/* Mismo lugar que el avatar: 1px del borde + pl-2 (8px) + ml-1 (4px); (64px - 40px) / 2 + 1px arriba. */}
            {equipped?.frame && (
              <div className="absolute pointer-events-none" style={{ left: 13, top: 13, width: 40, height: 40, zIndex: 5 }}>
                <CosmeticFrame equipped={equipped} />
              </div>
            )}
            </div>
          )}
        </div>

        {/* Right Section: Logout / Login-Registrarse */}
        <div className="flex items-center gap-2 sm:gap-3 justify-self-end">
          <SnowToggle />
          {currentUser?.id ? (
            <>
            <button
              type="button"
              onClick={() => navigate("/chips")}
              title={t("sidebar.comprarFichas")}
              className="hud-btn buy-chips-btn flex-shrink-0"
            >
              <span className="hud-btn-inner">
                <span className="buy-chips-coin" aria-hidden="true">
                  <span className="material-symbols-outlined">add</span>
                </span>
                <span className="hidden sm:inline">{t("sidebar.comprarFichas")}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={handleLogOut}
              title={t("nav.cerrarSesion")}
              className="hud-btn hud-btn-logout flex-shrink-0"
            >
              <span className="hud-btn-inner">
                <span className="material-symbols-outlined text-[20px]">logout</span>
              </span>
            </button>
            </>
          ) : (
            <div className="flex gap-3">
              <Login className="px-6 py-2.5 rounded-sm border border-primary/40 text-primary text-xs font-bold uppercase tracking-widest hover:bg-primary/10 transition-all btn-hover-glow cursor-pointer bg-transparent">
                {t("nav.entrar")}
              </Login>
              <RegistroForm className="px-6 py-2.5 rounded-sm gold-gradient text-black text-xs font-bold uppercase tracking-widest transition-all btn-hover-glow cursor-pointer border-0">
                {t("nav.registrarse")}
              </RegistroForm>
            </div>
          )}
        </div>
      </div>
      {xmas && (
        <div className="xmas-garland" aria-hidden="true">
          <span className="xmas-garland-css" />
        </div>
      )}
    </header>
  );
}