/**
 * Interruptores de los carteles de instrucciones / tutoriales de "NUEVO!".
 *
 * Están apagados para que no le salgan a todas las cuentas cada vez que abren un navegador
 * nuevo (el "visto" se guarda en localStorage, que es por navegador). El código de cada cartel
 * se conserva: para volver a mostrar uno, ponelo en true (y si querés que lo vean también
 * quienes ya lo cerraron, subí la versión de su clave de localStorage).
 *
 * Cómo crear un cartel nuevo: ver src/components/InstructionTip/LEEME.md
 */
export const SHOW_TUTORIALS = {
  // Aviso "NUEVO!" sobre la burbuja del chat general (src/components/GlobalChat/globalChat.jsx).
  globalChat: false,
  // Tour por pasos de las misiones (src/components/Missions/missionsTour.jsx, montado en App.jsx).
  missions: false,
  // Aviso del evento de Navidad (src/components/ChristmasEvent/christmasTour.jsx). Solo sale con el evento activo.
  christmas: true,
};
