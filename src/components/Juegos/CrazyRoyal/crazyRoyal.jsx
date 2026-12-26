import React from "react";
import { useSelector } from "react-redux";
import GameFrame from "../GameFrame/gameFrame";
import useChatToken from "../../../utils/useChatToken";

// Crazy Royal: rueda de premios en vivo (rondas compartidas cada 45 s) con 4 mini juegos y chat.
// Build de 2377x1080 como la ruleta; el chatToken habilita el chat privado dentro del juego.
const CrazyRoyal = () => {
  const currentUser = useSelector((state) => state.currentUser);
  const jugadorID = currentUser?.id || "default-id";
  const chat = useChatToken(currentUser?.id);
  const gameURL = `https://royalruleta.s3.us-east-2.amazonaws.com/granrueda/index.html?jugadorID=${jugadorID}&chatToken=${encodeURIComponent(chat.token)}`;

  return <GameFrame src={jugadorID && chat.ready ? gameURL : null} title="Crazy Royal" nativeWidth={2377} nativeHeight={1080} />;
};

export default CrazyRoyal;
