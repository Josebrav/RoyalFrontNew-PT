import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import GameFrame from "../GameFrame/gameFrame";
import { ROYAL_SLOTS_LOBBY, HUB_SLOTS, HUB_ORIGINS } from "../../../data/slotHub";

// Lobby de slots. Siempre se queda en /game/royalslots (sin ?juego= en el link): al elegir una slot
// en el lobby se cambia lo que muestra el marco por el build propio de esa slot (con ?hub=royalslots,
// para que muestre su casita), que se descarga de S3 con su pantalla de carga; al volver se muestra
// el lobby otra vez. Al recargar la pagina se vuelve al lobby. Ver src/data/slotHub.js.
const RoyalSlots = () => {
  const currentUser = useSelector((state) => state.currentUser);
  const jugadorID = currentUser?.id || "default-id";
  const [searchParams, setSearchParams] = useSearchParams();
  const [slug, setSlug] = useState(null);
  const slot = slug ? HUB_SLOTS[slug] : null;

  // Links viejos con ?juego=<slug>: se limpian (el lobby nuevo decide que slots estan desbloqueadas).
  useEffect(() => {
    if (searchParams.has("juego")) setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const onMessage = (event) => {
      if (!HUB_ORIGINS.has(event.origin)) return;
      const data = event.data;
      if (!data || typeof data !== "object") return;
      if (data.type === "royalslots:open" && HUB_SLOTS[data.game]) {
        setSlug(data.game);
      } else if (data.type === "royalslots:lobby") {
        setSlug(null);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const src = jugadorID
    ? slot
      ? `${slot.url(jugadorID)}&hub=royalslots`
      : ROYAL_SLOTS_LOBBY.url(jugadorID)
    : null;

  return (
    <GameFrame
      src={src}
      title={slot ? `Royal Slots · ${slot.title}` : ROYAL_SLOTS_LOBBY.title}
      nativeWidth={(slot || ROYAL_SLOTS_LOBBY).nativeWidth}
      nativeHeight={(slot || ROYAL_SLOTS_LOBBY).nativeHeight}
      onBack={slot ? () => setSlug(null) : undefined}
      backLabel="Lobby"
    />
  );
};

export default RoyalSlots;
