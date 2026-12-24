import ChakraScope from "../ui/ChakraScope";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Box, Spinner, Center } from "@chakra-ui/react";
import axios from "axios";
import API_URL from "../../api/rutaApi";
import { tokenStore } from "../../api/tokenStore";

// Build de prueba del vestidor (inventario en el servidor). Solo la ven admins y mods, los mismos
// para los que el back activa el inventario con AVATAR_INVENTORY_MODE=admins. Sin la variable, todos
// ven el build de siempre.
const VESTIDOR_URL = "https://baazaar.s3.us-east-2.amazonaws.com/vestidor/index.html";
const VESTIDOR_TEST_URL = (import.meta.env.VITE_VESTIDOR_TEST_URL || "").trim();

const RoyalStoreInner = () => {
  const currentUser = useSelector((state) => state.currentUser);
  const jugadorID = currentUser?.id || "default-id";
  const isStaff = currentUser?.role === "admin" || currentUser?.role === "mod";

  // Token de juego: el servidor identifica al jugador al cobrar las compras por este token y no por
  // el jugadorID de la URL (igual que los juegos, ver GameFrame).
  const [gameToken, setGameToken] = useState({ value: "", ready: false });
  useEffect(() => {
    let cancelled = false;
    setGameToken({ value: "", ready: false });
    if (!currentUser?.id || !tokenStore.get()) {
      setGameToken({ value: "", ready: true });
      return undefined;
    }
    axios
      .post(`${API_URL}/games/session-token`, {})
      .then(({ data }) => !cancelled && setGameToken({ value: data?.token || "", ready: true }))
      .catch(() => !cancelled && setGameToken({ value: "", ready: true }));
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  // Build de Unity del Vestidor (va dentro de un iframe, no se ve en la barra de direcciones). Ya no
  // lleva el JWT de la sesion (?token=): el vestidor no lo usa y el servidor lo identifica por el
  // token de juego.
  const baseURL = isStaff && VESTIDOR_TEST_URL ? VESTIDOR_TEST_URL : VESTIDOR_URL;
  // En desarrollo (back en localhost) el vestidor tiene que hablar con ese back y no con producción:
  // el token de juego y las prendas reclamadas son de la base local. El vestidor solo acepta
  // producción o localhost en ?api=.
  const apiParam = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(API_URL)
    ? `&api=${encodeURIComponent(API_URL.replace(/\/$/, ""))}`
    : "";
  const royalStoreURL = `${baseURL}?jugadorID=${jugadorID}&gameToken=${encodeURIComponent(gameToken.value)}${apiParam}`;

  return (
    <Box
      w="100%"
      h="calc(100vh - 96px)"
      bg="gray.900"
      display="flex"
      flexDirection="column"
      overflow="hidden"
    >
      {jugadorID && gameToken.ready ? (
        <Box
          flex="1"
          position="relative"
          w="100%"
          h="100%"
          bg="gray.800"
          overflow="hidden"
        >
          <iframe
            src={royalStoreURL}
            title="RoyalStore"
            style={{
              width: "100%",
              height: "100%",
              border: "none",
              display: "block",
            }}
          />
        </Box>
      ) : (
        <Center h="100%">
          <Spinner size={{ base: "md", md: "xl" }} color="teal.300" />
        </Center>
      )}
    </Box>
  );
};

// Chakra solo aca adentro (ver ui/ChakraScope).
const RoyalStore = () => (
  <ChakraScope>
    <RoyalStoreInner />
  </ChakraScope>
);

export default RoyalStore;
