import React from "react";
import { useSelector } from "react-redux";
import GameFrame from "../GameFrame/gameFrame";

// Video Bingo (lobby con Tiki Island y Neon Party). En prueba: la ruta solo deja entrar a admins y mods
// (ProtectedRoute) y el servidor rechaza las jugadas del resto. Build de 2377x1080 como las slots.
const VIDEO_BINGO_URL = "https://royalruleta.s3.us-east-2.amazonaws.com/videobingo/index.html";

const VideoBingo = () => {
  const currentUser = useSelector((state) => state.currentUser);
  const jugadorID = currentUser?.id;

  return (
    <GameFrame
      src={jugadorID ? `${VIDEO_BINGO_URL}?jugadorID=${jugadorID}` : null}
      title="Video Bingo"
      nativeWidth={2377}
      nativeHeight={1080}
    />
  );
};

export default VideoBingo;
