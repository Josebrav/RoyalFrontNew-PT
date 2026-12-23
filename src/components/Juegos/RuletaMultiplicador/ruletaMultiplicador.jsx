import React from "react";
import { useSelector } from "react-redux";
import GameFrame from "../GameFrame/gameFrame";
import useChatToken from "../../../utils/useChatToken";

// Ruleta con números de la suerte y multiplicadores (mismo diseño 2377x1080 que la ruleta común).
const RuletaMultiplicador = () => {
  const currentUser = useSelector((state) => state.currentUser);
  const jugadorID = currentUser?.id || "default-id";
  const chat = useChatToken(currentUser?.id);
  const gameURL = `https://royalruleta.s3.us-east-2.amazonaws.com/ruletamulti/index.html?jugadorID=${jugadorID}&chatToken=${encodeURIComponent(chat.token)}`;

  return <GameFrame src={jugadorID && chat.ready ? gameURL : null} title="Ruleta Multiplicador" nativeWidth={2377} nativeHeight={1080} />;
};

export default RuletaMultiplicador;
