import { useSelector } from "react-redux";
import API_URL from "../../api/rutaApi";
import GameFrame from "../Juegos/GameFrame/gameFrame";

// Build de prueba del vestidor (inventario en el servidor). Solo la ven admins y mods, los mismos
// para los que el back activa el inventario con AVATAR_INVENTORY_MODE=admins. Sin la variable, todos
// ven el build de siempre.
const VESTIDOR_URL = "https://baazaar.s3.us-east-2.amazonaws.com/vestidor/index.html";
const VESTIDOR_TEST_URL = (import.meta.env.VITE_VESTIDOR_TEST_URL || "").trim();

// Va en el mismo marco que los juegos (GameFrame): token de juego, pantalla completa en el celular y
// giro a horizontal si el teléfono está vertical. El vestidor es 16:9.
const RoyalStore = () => {
  const currentUser = useSelector((state) => state.currentUser);
  const jugadorID = currentUser?.id;
  const isStaff = currentUser?.role === "admin" || currentUser?.role === "mod";

  const baseURL = isStaff && VESTIDOR_TEST_URL ? VESTIDOR_TEST_URL : VESTIDOR_URL;
  // En desarrollo (back en localhost) el vestidor tiene que hablar con ese back y no con producción:
  // el token de juego y las prendas reclamadas son de la base local. El vestidor solo acepta
  // producción o localhost en ?api=.
  const apiParam = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(API_URL)
    ? `&api=${encodeURIComponent(API_URL.replace(/\/$/, ""))}`
    : "";

  return (
    <GameFrame
      src={jugadorID ? `${baseURL}?jugadorID=${jugadorID}${apiParam}` : null}
      title="RoyalStore"
      nativeWidth={1920}
      nativeHeight={1080}
    />
  );
};

export default RoyalStore;
