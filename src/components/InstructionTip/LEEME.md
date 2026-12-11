# Carteles de instrucciones ("NUEVO!")

Hay dos formatos guardados para reutilizar:

1. **`InstructionTip`** (`instructionTip.jsx`): globo flotante con pastilla dorada, título,
   texto y X. Es el que usaba el chat general sobre su burbuja.
2. **Tour por pasos** (`src/components/Missions/missionsTour.jsx`): coach marks que resaltan
   elementos con `data-tour="..."` y navegan entre pasos. Para uno nuevo, copiar ese archivo y
   cambiar `TOUR_KEY`, `STEPS` (selector `target`, ruta, claves i18n) y los `data-tour`.

Todos están apagados desde `src/config/tutorials.js` (`SHOW_TUTORIALS`).

## Crear un cartel nuevo con InstructionTip

1. Agregar los textos en `src/i18n` (es/en/pt), p. ej. `miFeature.new.badge`, `.headline`,
   `.hint`, `.dismiss`.
2. Agregar un interruptor en `src/config/tutorials.js`, p. ej. `miFeature: true`.
3. En el componente que anuncia la función:

```jsx
import InstructionTip from "../InstructionTip/instructionTip";
import { wasSeen, markSeen } from "../InstructionTip/seenFlag";
import { SHOW_TUTORIALS } from "../../config/tutorials";

// Subir la versión (v2, v3...) hace que vuelva a salir a quienes ya lo cerraron.
const TIP_KEY = "miFeature:newFeatureNotice:v1";

const [showTip, setShowTip] = useState(false);

useEffect(() => {
  if (!SHOW_TUTORIALS.miFeature || wasSeen(TIP_KEY)) return undefined;
  const timer = setTimeout(() => {
    setShowTip(true);
    markSeen(TIP_KEY); // se marca al mostrarse: sale una sola vez por navegador
  }, 2000);
  return () => clearTimeout(timer);
}, []);

{showTip && (
  <InstructionTip
    badge={t("miFeature.new.badge")}
    headline={t("miFeature.new.headline")}
    hint={t("miFeature.new.hint")}
    dismissLabel={t("miFeature.new.dismiss")}
    onOpen={() => { setShowTip(false); /* abrir la función */ }}
    onDismiss={() => setShowTip(false)}
    positionClassName="fixed z-[61] right-4 bottom-24 w-64 max-w-[calc(100vw-2rem)]"
    arrowClassName="-bottom-1.5 right-9"
  />
)}
```

Nota: el "visto" vive en localStorage, o sea **por navegador**, no por cuenta. Por eso un
navegador nuevo lo vuelve a mostrar. Si se quiere "una vez por cuenta", habría que guardarlo
en el backend.

## Reactivar los carteles existentes

- Chat general: `SHOW_TUTORIALS.globalChat = true` (clave `globalChat:newFeatureNotice:v1`).
- Misiones: `SHOW_TUTORIALS.missions = true` (clave `missions:tour:v1`).
