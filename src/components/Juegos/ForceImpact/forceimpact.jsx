import React from "react";
import { useSelector } from "react-redux";
import GameFrame from "../GameFrame/gameFrame";
import { HUB_SLOTS } from "../../../data/slotHub";

// El build de Force Impact tiene la resolucion de la maquina (2377x1080).
const ForceImpact = () => {
  const currentUser = useSelector((state) => state.currentUser);
  const jugadorID = currentUser?.id || "default-id";
  const game = HUB_SLOTS.forceimpact;

  return <GameFrame src={jugadorID ? game.url(jugadorID) : null} title={game.title} nativeWidth={2377} nativeHeight={1080} />;
};

export default ForceImpact;
