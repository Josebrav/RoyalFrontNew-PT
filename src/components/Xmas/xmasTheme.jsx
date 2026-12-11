import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useSnowEnabled, useXmasActive } from "../../utils/xmasTheme";
import Snowfall from "./snowfall";

// Prende/apaga la clase theme-xmas en <html> (colores en index.css) y dibuja la nieve.
// La nieve no va dentro de los juegos ni del RoyalStore: ahí corre Unity y conviene no gastar GPU.
export default function XmasTheme() {
  const active = useXmasActive();
  const snow = useSnowEnabled();
  const { pathname } = useLocation();

  useEffect(() => {
    document.documentElement.classList.toggle("theme-xmas", active);
    return () => document.documentElement.classList.remove("theme-xmas");
  }, [active]);

  const inGame = pathname.includes("/game") || pathname === "/royalstore";
  if (!active || !snow || inGame) return null;
  return <Snowfall />;
}
