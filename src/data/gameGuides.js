// Contenido extra de las fichas publicas de los juegos (/juegos/:slug), solo en espanol por ahora:
//  - ES_SLOT_TEXTS: descripcion y preguntas propias de cada tragamonedas (antes todas usaban el mismo
//    texto generico).
//  - ES_GUIDES: guia "Como jugar" paso a paso y consejos de cada juego.
// Pensado para que la pagina tenga texto propio y util (lo piden los buscadores y AdSense). Escribir
// solo cosas que el juego realmente hace.

const FREE = {
  q: "¿Se juega con dinero real?",
  a: "No. Todo se juega con fichas virtuales que no se cambian por dinero ni por premios: es solo entretenimiento. Al crear tu cuenta recibís fichas de regalo y todos los días hay un bono diario.",
};

const slotFaq = (name, extra = []) => [
  ...extra,
  {
    q: `¿${name} se puede jugar gratis?`,
    a: `Sí. ${name} se juega con las fichas virtuales gratis de tu cuenta, desde el celular o la PC, sin descargar nada. Las fichas no se cambian por dinero: es solo para divertirse.`,
  },
  {
    q: `¿Lo que gano en ${name} suma para los rankings?`,
    a: "Sí. Las fichas que ganás en las tragamonedas suman para el ranking semanal y mensual de Royal Slots y para tu nivel de jugador.",
  },
];

export const ES_SLOT_TEXTS = {
  "royal-joker": {
    about: [
      "Royal Joker es la tragamonedas clásica de RoyalJuegos, con la estética de las máquinas de frutas de toda la vida y un ambiente de circo, con el Joker como protagonista.",
      "Tiene comodines que ayudan a completar las líneas, un bono de cartas y tiradas gratis, y una celebración especial cuando el premio supera 10 veces la apuesta. Es la mejor opción si estás empezando con las tragamonedas.",
    ],
    faq: slotFaq("Royal Joker", [
      {
        q: "¿Qué es el bono de cartas de Royal Joker?",
        a: "Es un bono especial del juego, aparte de las tiradas gratis, en el que podés sumar fichas extra con las cartas.",
      },
    ]),
  },
  santawilds: {
    about: [
      "Santa Wilds es la tragamonedas navideña de RoyalJuegos, con símbolos de Navidad dentro de un marco de bastones de caramelo con luces y nieve que cae.",
      "Tiene comodines, tiradas gratis y multiplicadores, y una gran celebración de Navidad cuando sale un premio grande. Ideal para jugar en las fiestas, aunque se puede jugar todo el año.",
    ],
    faq: slotFaq("Santa Wilds", [
      {
        q: "¿Qué tiene de especial Santa Wilds?",
        a: "Es una tragamonedas con temática de Navidad, con comodines que completan líneas, tiradas gratis y multiplicadores durante el bono.",
      },
    ]),
  },
  sugarcalavera: {
    about: [
      "Sugar Calavera está inspirada en el Día de Muertos mexicano: calaveritas de azúcar, guitarras, maracas, velas y sombreros, con un marco de calaveras que se ríen cuando ganás.",
      "Se juega con 9 líneas de pago. Tiene comodín (WILD) y WILD dorado, y los símbolos SCATTER dan giros gratis: 3 dan 9 giros, 4 dan 12 y 5 dan 20. También podés comprar el bono para entrar directo a los giros gratis.",
    ],
    faq: slotFaq("Sugar Calavera", [
      {
        q: "¿Cuántos giros gratis da Sugar Calavera?",
        a: "Con 3 SCATTER ganás 9 giros gratis, con 4 ganás 12 y con 5 ganás 20.",
      },
    ]),
  },
  furiaolimpo: {
    about: [
      "Furia del Olimpo es la tragamonedas de los dioses griegos: Zeus, el tridente de Poseidón, el medallón del rayo, ánforas y coronas de laurel en un tablero de 5 rodillos y 4 filas con líneas de pago.",
      "Su característica más especial está en los giros gratis: durante el bono desaparecen las letras (A, K, Q, J y 10) y solo quedan los símbolos de los dioses, que son los que más pagan. Si no querés esperar, podés comprar los giros gratis.",
    ],
    faq: slotFaq("Furia del Olimpo", [
      {
        q: "¿Qué pasa en los giros gratis de Furia del Olimpo?",
        a: "Se eliminan los símbolos de letras (A, K, Q, J y 10), así que en los rodillos solo aparecen los símbolos de los dioses y los comodines, que pagan más.",
      },
    ]),
  },
  gildedcobra: {
    about: [
      "Gilded Cobra te lleva al antiguo Egipto, con la cobra dorada como símbolo principal. Sus rodillos son escalonados: el primero muestra 2 símbolos, el segundo 3, y así hasta el quinto, que muestra 6.",
      "Gracias a ese diseño tiene 720 formas de ganar: pagan los símbolos iguales en rodillos seguidos desde la izquierda, en cualquier fila. Tiene comodines, giros gratis, un bono de huevos con multiplicadores y la opción de comprar el bono.",
    ],
    faq: slotFaq("Gilded Cobra", [
      {
        q: "¿Qué son las 720 formas de ganar?",
        a: "En lugar de líneas fijas, pagan los símbolos iguales que aparecen en rodillos consecutivos desde la izquierda, en cualquier posición. Con rodillos de 2, 3, 4, 5 y 6 símbolos hay 720 combinaciones posibles.",
      },
    ]),
  },
  jokerwilds: {
    about: [
      "Joker Wilds es la tragamonedas del bufón: 5 rodillos y 3 filas con Jokers, coronas, cofres y gemas de colores.",
      "Paga cuando un símbolo aparece en rodillos seguidos empezando por el primero, en cualquier fila. Cada símbolo paga según su tabla, y el premio máximo son 5 Jokers, que pagan 2.000 veces la apuesta.",
    ],
    faq: slotFaq("Joker Wilds", [
      {
        q: "¿Cuánto paga el Joker en Joker Wilds?",
        a: "Cinco Jokers en rodillos seguidos desde el primero pagan 2.000 veces la apuesta, el premio más alto del juego.",
      },
    ]),
  },
  sweettreats: {
    about: [
      "Sweet Treats es una tragamonedas de chocolates y bombones con un tablero de 5x5. No tiene líneas: cuando aparecen 4 o más chocolates iguales en cualquier lugar, explotan, pagan y caen chocolates nuevos, que pueden formar otra combinación (premios en cascada).",
      "En cualquier giro pueden caer multiplicadores; al terminar la cascada, si hubo premio, se multiplica por la suma de los multiplicadores en pantalla. Con 3 o más símbolos de giro gratis ganás 10 giros gratis (y 5 más si vuelven a salir), con más multiplicadores.",
    ],
    faq: slotFaq("Sweet Treats", [
      {
        q: "¿Cómo funcionan las cascadas en Sweet Treats?",
        a: "Cuando hay 4 o más chocolates iguales en el tablero, explotan y pagan. Los de arriba caen a ocupar su lugar y, si se forma otra combinación, vuelve a pagar, todo en el mismo giro.",
      },
    ]),
  },
  gomitas: {
    about: [
      "Gomitas Espaciales es una tragamonedas neón de ositos de gomita en el espacio, con 5 rodillos, 3 filas y 243 formas de ganar.",
      "En los giros gratis los premios se multiplican por 3, y con 3 símbolos BONUS se activa la máquina de gomitas, un bono en el que elegís premios.",
    ],
    faq: slotFaq("Gomitas Espaciales", [
      {
        q: "¿Qué es la máquina de gomitas?",
        a: "Es el bono de Gomitas Espaciales: se activa con 3 símbolos BONUS y te deja elegir entre varias gomitas que esconden premios.",
      },
    ]),
  },
  oceanriches: {
    about: [
      "Ocean Riches es una tragamonedas de pesca en el fondo del mar, con 5 rodillos, 3 filas y 243 formas de ganar. Los peces traen un valor en fichas, y cuando aparece el pescador (que también es comodín) recoge todos los peces de la pantalla y cobrás sus valores.",
      "El pelícano multiplica lo que recoge el pescador en ese giro por 2, 3 o 5. Con 3, 4 o 5 monedas ganás 10, 12 o 15 giros gratis, en los que cada 3 pescadores sube la marea: 5 giros más y un multiplicador mayor para lo que se recoge. Con 3 cofres se activa el bono de las burbujas.",
    ],
    faq: slotFaq("Ocean Riches", [
      {
        q: "¿Qué hace el pescador en Ocean Riches?",
        a: "El pescador es comodín y además recoge todos los peces con valor que haya en pantalla: cobrás la suma de esos valores, en el juego normal y en los giros gratis.",
      },
      {
        q: "¿Qué es la marea en los giros gratis?",
        a: "Cada 3 pescadores que juntás durante los giros gratis sube la marea: sumás 5 giros más y lo que recoge el pescador se multiplica por 2, después por 3 y por 5.",
      },
    ]),
  },
  forceimpact: {
    about: [
      "Force Impact es una tragamonedas anime con 6 rodillos, 4 filas y 4096 formas de ganar, con gemas elementales, libros, pociones, cristales y monedas. El WILD reemplaza a todos los símbolos menos al emblema SCATTER.",
      "Con 3 o más emblemas llega El Despertar Legendario: elegís un héroe y jugás sus tiradas gratis. Sombra sube el multiplicador en cada tirada, Hielo deja los WILD congelados, Fuego multiplica cada premio entre x2 y x10, la Hechicera agrega WILD extra y Viento expande los WILD a todo el rodillo. También podés comprar el bonus.",
    ],
    faq: slotFaq("Force Impact", [
      {
        q: "¿Qué héroe conviene elegir en Force Impact?",
        a: "Todos pagan lo mismo en promedio; cambia el estilo. Sombra da pocas tiradas con multiplicador que crece, Hielo da 15 tiradas con WILD fijos y Fuego da premios multiplicados al azar. Elegí el que más te guste.",
      },
    ]),
  },
  christmasmagic: {
    about: [
      "Christmas Magic es una tragamonedas navideña con 5 rodillos, 3 filas y 243 formas de ganar, con regalos, campanas, muñecos de nieve, renos y adornos. Papá Noel es el WILD y reemplaza a todos los símbolos menos al SCATTER.",
      "Cada vez que sale Papá Noel se expande y cubre todo su rodillo, en el juego normal y en los giros gratis. Con 3, 4 o 5 SCATTER ganás 10, 12 o 15 giros gratis, y también podés comprarlos.",
    ],
    faq: slotFaq("Christmas Magic", [
      {
        q: "¿Cuándo se expande el WILD de Christmas Magic?",
        a: "Siempre: cada Papá Noel que cae se estira y ocupa las 3 posiciones de su rodillo, tanto en el juego normal como en los giros gratis.",
      },
    ]),
  },
  gamerzone: {
    about: [
      "Gamer Zone es una tragamonedas arcade de luces neón y símbolos gamer, con 5 rodillos, 3 filas y 243 formas de ganar. El WILD reemplaza a todos los símbolos menos al SCATTER.",
      "Con 3, 4 o 5 SCATTER ganás 10, 12 o 15 giros gratis. Durante los giros gratis, cada WILD que sale se expande y cubre todo su rodillo, lo que multiplica las combinaciones. También podés comprar los giros gratis.",
    ],
    faq: slotFaq("Gamer Zone", [
      {
        q: "¿Qué es el WILD expansivo de Gamer Zone?",
        a: "En los giros gratis, cuando sale un WILD se estira y ocupa las 3 posiciones de su rodillo, así completa muchas más combinaciones.",
      },
    ]),
  },
  royalcats: {
    about: [
      "Royal Cats es la tragamonedas de los gatos de la realeza, ambientada en un jardín mágico de palacio: gatos blancos, negros y naranjas, gatitos, platos de leche y campanas, con 5 rodillos, 3 filas y 243 formas de ganar. La corona es el comodín (WILD).",
      "Con 3, 4 o 5 huellas ganás 10, 12 o 15 giros gratis, en los que cada WILD que cae queda pegado (sticky) hasta el final del bono. Con 3 ovillos se activa el bono «Ovillos del palacio», en el que vas abriendo ovillos con multiplicadores de x2 a x50 hasta que aparece el gato.",
    ],
    faq: slotFaq("Royal Cats", [
      {
        q: "¿Qué son los WILD pegajosos de Royal Cats?",
        a: "En los giros gratis, cada corona (WILD) que aparece se queda fija en su lugar hasta que terminan los giros, así ayuda a formar premios en todos los giros que quedan.",
      },
    ]),
  },
  sweetfuturist: {
    about: [
      "Sweet Futurist es una tragamonedas de chocolates de neón con estética futurista, con 5 rodillos, 3 filas y 243 formas de ganar.",
      "En los giros gratis los WILD quedan pegados (sticky) hasta el final del bono, y con los símbolos de bono se activa «Regalos neón», un bono en el que abrís regalos con multiplicadores.",
    ],
    faq: slotFaq("Sweet Futurist", [
      {
        q: "¿Qué tiene de especial Sweet Futurist?",
        a: "Sus giros gratis con WILD pegajosos, que se quedan fijos hasta que termina el bono, y el bono de «Regalos neón», donde elegís regalos con multiplicadores.",
      },
    ]),
  },
  chocolate: {
    about: [
      "Chocolate Slot es una tragamonedas ambientada en una fábrica de chocolate, con 6 rodillos escalonados de 5, 4, 3, 3, 4 y 5 símbolos y 3600 formas de ganar. Los símbolos son frutillas bañadas, corazones, trufas, bombones de avellana, canastitas de nueces y tabletas, y hay un comodín (WILD) que reemplaza a los demás. Con los regalos (SCATTER) ganás tiradas gratis con premios x2, que también se pueden comprar.",
      "Cada símbolo de bono que sale suma chocolates a la olla de arriba de los rodillos, y cada apuesta tiene su propia olla. Cuando la olla rebalsa empieza el bonus de chocolates dorados: los dorados que caen se quedan fijos, cada uno con un premio, y cada dorado nuevo vuelve a dar 3 tiradas. Si llenás toda la pantalla, además ganás el jackpot progresivo.",
    ],
    faq: slotFaq("Chocolate Slot", [
      {
        q: "¿Cómo se llena la olla de Chocolate Slot?",
        a: "Con los símbolos de bono: cada uno que cae suma chocolates a la olla de la apuesta que estás jugando. Cuanto más llena está, más probable es que rebalse y empiece el bonus de chocolates dorados.",
      },
      {
        q: "¿Cómo se gana el jackpot?",
        a: "En el bonus de chocolates dorados, llenando todas las casillas de la pantalla con dorados. El pozo crece con cada giro de todos los jugadores.",
      },
    ]),
  },
  "gema-of-gold": {
    about: [
      "Gema of Gold es una tragamonedas de gemas preciosas y oro, ambientada en una bóveda del tesoro. Arriba del tablero están los cuatro pozos: GRAND, MAJOR, MINOR y MINI.",
      "Además de los premios normales tiene bonos, y cuando sale un premio grande o uno de los pozos, se arma una celebración especial en la bóveda.",
    ],
    faq: slotFaq("Gema of Gold", [
      {
        q: "¿Qué son GRAND, MAJOR, MINOR y MINI?",
        a: "Son los cuatro pozos de premios de Gema of Gold, de mayor a menor. Se muestran arriba del tablero y se pueden ganar durante el juego.",
      },
    ]),
  },
  trivia: {
    about: [
      "Trivia Royal es el juego de preguntas y respuestas de RoyalJuegos: más de 600 preguntas de fútbol, historia, cultura general y muchas categorías más. Cada jugador elige cuántas fichas apostar y recibe su propia pregunta.",
      "Tenés 20 segundos para responder. El premio depende de la dificultad: las preguntas fáciles pagan 1,5 veces lo apostado, las medias el doble y las difíciles el triple. Si dudás, podés usar ayudas: quitar una opción incorrecta o sumar 15 segundos más. Mientras jugás, podés charlar con los demás en el chat.",
    ],
    faq: [
      {
        q: "¿Cómo se juega a Trivia Royal?",
        a: "Elegís tu apuesta en fichas, aparece una pregunta con varias opciones y tenés 20 segundos para elegir la correcta. Si acertás, cobrás según la dificultad de la pregunta.",
      },
      {
        q: "¿Qué ayudas hay en Trivia Royal?",
        a: "Hay dos: «-1», que quita una opción incorrecta, y «+TIEMPO», que suma 15 segundos. Cada una cuesta el 25% de tu apuesta y se puede usar una vez por pregunta.",
      },
      {
        q: "¿Se repiten las preguntas?",
        a: "El juego evita repetirte las preguntas que ya te tocaron hace poco, así que podés jugar mucho tiempo sin ver las mismas.",
      },
      FREE,
    ],
  },
};

// Guia paso a paso y consejos de cada juego.
const SLOT_GUIDE = {
  howTo: [
    "Entrá con tu cuenta y abrí la tragamonedas desde Royal Slots o desde la lista de juegos.",
    "Elegí cuántas fichas apostar por giro con los botones + y −.",
    "Tocá GIRAR. Si se forman combinaciones ganadoras, las fichas se suman solas a tu saldo.",
    "Si salen los símbolos especiales (SCATTER o BONUS), se activan los giros gratis o el bono del juego.",
    "Usá el botón «i» para ver la tabla de pagos y las reglas de esa máquina.",
  ],
  tips: [
    "Antes de jugar, mirá la tabla de pagos (botón «i»): ahí está cuánto paga cada símbolo y qué activa el bono.",
    "Elegí una apuesta que te permita jugar muchos giros con tu saldo, así disfrutás más el juego.",
    "Los modos automático y turbo son cómodos, pero jugar giro por giro te deja ver mejor cada premio.",
    "Recordá que cada giro es al azar: no hay trucos ni rachas que se puedan predecir.",
  ],
};

export const ES_GUIDES = {
  bingo: {
    howTo: [
      "Entrá con tu cuenta y abrí Bingo.",
      "Elegí una sala según el valor del cartón.",
      "Comprá uno o varios cartones antes de que empiece la partida.",
      "El bolillero canta los números solo y tus cartones se marcan automáticamente.",
      "Si completás una línea, una doble línea o el cartón entero (¡bingo!), ganás fichas.",
    ],
    tips: [
      "Más cartones te dan más chances en esa partida, pero también cuestan más fichas: elegí una cantidad cómoda.",
      "Las salas con cartones más caros reparten premios más grandes.",
      "Usá el chat para saludar a los demás jugadores: el bingo es más lindo en compañía.",
    ],
  },
  royalslots: SLOT_GUIDE,
  "royal-ruleta": {
    howTo: [
      "Entrá a Royal Ruleta y elegí una mesa.",
      "Elegí el valor de ficha y tocá los números o las apuestas exteriores (rojo/negro, par/impar, docenas, columnas).",
      "Cuando termina el tiempo de apuestas, la rueda gira para todos los jugadores de la mesa.",
      "Si la bola cae en uno de tus números o apuestas, cobrás según lo que paga cada apuesta.",
    ],
    tips: [
      "Las apuestas exteriores (rojo/negro, par/impar) pagan menos pero salen más seguido; el pleno paga 35 a 1 pero es más difícil.",
      "Es ruleta europea, con un solo cero.",
      "Ningún sistema de apuestas cambia las probabilidades: cada giro es independiente del anterior.",
    ],
  },
  "royal-poker": {
    howTo: [
      "Entrá a Póker y elegí una mesa.",
      "Llevá a la mesa la cantidad de fichas que quieras de tu saldo.",
      "Recibís 2 cartas propias; en la mesa se van abriendo 5 cartas comunitarias (flop, turn y river).",
      "En cada ronda podés pasar, igualar, subir o retirarte.",
      "Gana el pozo quien arme la mejor mano de 5 cartas, o quien quede solo en la mano.",
      "Al levantarte, las fichas que tengas en la mesa vuelven a tu cuenta.",
    ],
    tips: [
      "No hace falta jugar todas las manos: retirarte con cartas malas te ahorra fichas.",
      "Prestá atención a tu posición en la mesa: hablar último te da más información.",
      "Aprendé el orden de las manos (de escalera real a carta alta) antes de apostar fuerte.",
    ],
  },
  blackjack: {
    howTo: [
      "Entrá a Blackjack y sentate en una mesa.",
      "Hacé tu apuesta y recibí dos cartas; el crupier recibe las suyas.",
      "Decidí si pedir otra carta, plantarte, doblar la apuesta o dividir un par.",
      "Ganás si sumás más que el crupier sin pasarte de 21, o si el crupier se pasa.",
    ],
    tips: [
      "Las figuras valen 10 y el as vale 1 u 11, según te convenga.",
      "Con 17 o más, plantarse suele ser lo más prudente.",
      "Un blackjack natural (as y una carta de 10) paga 3 a 2.",
    ],
  },
  domino: {
    howTo: [
      "Entrá a Dominó, elegí una sala y sentate en una mesa.",
      "Al empezar la mano se reparten las fichas.",
      "En tu turno, apoyá una ficha que coincida con uno de los extremos de la mesa.",
      "Si no tenés ninguna que sirva, pasás.",
      "Gana la mano quien se quede sin fichas primero; si se tranca, gana quien sume menos puntos.",
    ],
    tips: [
      "Tratá de deshacerte primero de las fichas con más puntos (las dobles altas).",
      "Fijate qué números ya salieron para adivinar qué fichas les quedan a los demás.",
      "Guardá variedad de números en la mano para no quedarte sin jugadas.",
    ],
  },
  buraco: {
    howTo: [
      "Entrá a Buraco y elegí una mesa 1 contra 1 o 2 contra 2.",
      "En tu turno, robá del mazo o levantá la pila de descarte.",
      "Bajá juegos: escaleras del mismo palo o grupos del mismo número.",
      "Al llegar a 7 cartas en un juego formás una canasta.",
      "Cuando te quedás sin cartas, tomás el muerto y seguís jugando.",
      "Para cerrar tenés que haber tomado el muerto y tener al menos una canasta limpia (sin comodines).",
    ],
    tips: [
      "Las canastas limpias valen más que las sucias: usá los comodines con cuidado.",
      "Levantar la pila de descarte puede darte muchas cartas útiles de golpe.",
      "En parejas, mirá qué juegos bajó tu compañero para completarlos.",
    ],
  },
  chinchon: {
    howTo: [
      "Entrá a Chinchón y sentate en una mesa.",
      "Se juega con la baraja española de 40 cartas; el 1 de oros es el comodín.",
      "En tu turno, robá una carta del mazo o de la pila de descarte y tirá una.",
      "Armá escaleras del mismo palo (3 o más cartas seguidas) o grupos del mismo número (3 o 4 cartas).",
      "Cuando tus cartas sueltas suman poco, cerrá la mano.",
      "Al final de cada ronda se suman los puntos sueltos; quien pasa el límite queda afuera.",
    ],
    tips: [
      "No te guardes cartas altas sueltas por mucho tiempo: suman muchos puntos si alguien cierra.",
      "Mirá lo que tiran los demás para saber qué juegos están armando.",
      "Chinchón (7 cartas seguidas del mismo palo, sin comodín) gana la partida al instante.",
    ],
  },
  minas: {
    howTo: [
      "Entrá a Minas y elegí tu apuesta.",
      "Elegí cuántas minas habrá escondidas en el tablero.",
      "Tocá casillas: cada diamante sube el multiplicador.",
      "Retirate cuando quieras para cobrar lo acumulado; si destapás una mina, perdés la apuesta.",
    ],
    tips: [
      "Con menos minas es más fácil avanzar, pero el multiplicador sube más despacio.",
      "Decidí antes de empezar hasta qué multiplicador querés llegar y retirate ahí.",
      "Cada casilla es al azar: no hay patrones para encontrar los diamantes.",
    ],
  },
  "royal-pachinka": {
    howTo: [
      "Entrá a Royal Pachinka y elegí tu apuesta.",
      "Soltá la bola desde arriba.",
      "La bola rebota entre los clavos hasta caer en una casilla.",
      "Cobrás tu apuesta multiplicada por el valor de esa casilla.",
    ],
    tips: [
      "Mirá los multiplicadores de cada casilla antes de soltar: cada bola cae al azar.",
      "Elegí una apuesta que te permita soltar muchas bolas y disfrutar el juego.",
    ],
  },
  trivia: {
    howTo: [
      "Entrá a Trivia Royal y elegí cuántas fichas apostar.",
      "Aparece una pregunta con varias opciones y un reloj de 20 segundos.",
      "Elegí la respuesta correcta antes de que se termine el tiempo.",
      "Si acertás, cobrás 1,5x, 2x o 3x tu apuesta según la dificultad.",
    ],
    tips: [
      "Si dudás entre dos opciones, usá la ayuda «-1» para quitar una incorrecta.",
      "Si necesitás pensar, «+TIEMPO» te da 15 segundos más.",
      "Las preguntas difíciles pagan el triple: buenas para cuando te sentís seguro del tema.",
    ],
  },
};

/** Guia "como jugar" y consejos del juego (solo espanol), o null. */
export function guideFor(game, locale) {
  if (!game || locale !== "es") return null;
  if (ES_GUIDES[game.slug]) return ES_GUIDES[game.slug];
  if (game.category === "slots" && game.status === "active") return SLOT_GUIDE;
  return null;
}
