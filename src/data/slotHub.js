// Royal Slots: el lobby (/game/royalslots) no tiene los juegos adentro. Al elegir una slot, el
// lobby (Unity) le pide a la pagina que muestre el build propio de esa slot en el mismo marco, sin
// salir de /game/royalslots (el link no cambia; al recargar se vuelve al lobby).
// Los slugs tienen que coincidir con SlotHub.Open(...) en RoyalSlots/Assets/Scripts/Open*.cs.

const withPlayer = (base) => (jugadorID) => `${base}?jugadorID=${jugadorID}`;

// Cada juego se muestra con su resolucion propia (la misma que en su pagina /game/<slug>), asi ocupa
// todo el ancho como en su ventana. El lobby es 2377x1080 (2026-12-13).
export const ROYAL_SLOTS_LOBBY = {
  title: "Royal Slots",
  nativeWidth: 2377,
  nativeHeight: 1080,
  url: withPlayer("https://royalslots.s3.us-east-2.amazonaws.com/RoyalSlots/index.html"),
};

export const HUB_SLOTS = {
  royaljoker: {
    title: "Royal Joker",
    nativeWidth: 1920,
    nativeHeight: 1080,
    url: withPlayer("https://royaljoker1.s3.us-east-2.amazonaws.com/Royaljoker/index.html"),
  },
  santawilds: {
    title: "Santa Wilds",
    nativeWidth: 1920,
    nativeHeight: 1080,
    url: withPlayer("https://santawilds.s3.us-east-2.amazonaws.com/SantaWilds/index.html"),
  },
  sugarcalavera: {
    title: "Sugar Calavera",
    nativeWidth: 1920,
    nativeHeight: 1080,
    url: withPlayer("https://sugarcalavera.s3.us-east-1.amazonaws.com/calavera/index.html"),
  },
  furiaolimpo: {
    title: "Furia del Olimpo",
    nativeWidth: 1920,
    nativeHeight: 1080,
    url: withPlayer("https://furiadelolimpo.s3.us-east-2.amazonaws.com/olimpo/index.html"),
  },
  gildedcobra: {
    title: "Gilded Cobra",
    nativeWidth: 1920,
    nativeHeight: 1080,
    url: withPlayer("https://gildedcobra.s3.us-east-2.amazonaws.com/gildedcobra/index.html"),
  },
  jokerwilds: {
    title: "Joker Wilds",
    nativeWidth: 1860,
    nativeHeight: 845,
    url: withPlayer("https://jokerwilds.s3.us-east-2.amazonaws.com/jokerwilds/index.html"),
  },
  sweettreats: {
    title: "Sweet Treats",
    nativeWidth: 1860,
    nativeHeight: 845,
    url: withPlayer("https://sweettreatsroyal.s3.us-east-2.amazonaws.com/sweettreats/index.html"),
  },
  gomitas: {
    title: "Gomitas Espaciales",
    nativeWidth: 1860,
    nativeHeight: 845,
    url: withPlayer("https://gomitas.s3.us-east-2.amazonaws.com/gomitas/index.html"),
  },
  oceanriches: {
    title: "Ocean Riches",
    nativeWidth: 1860,
    nativeHeight: 845,
    url: withPlayer("https://oceanrich.s3.us-east-2.amazonaws.com/oceanriches/index.html"),
  },
  forceimpact: {
    title: "Force Impact",
    nativeWidth: 2377,
    nativeHeight: 1080,
    url: withPlayer("https://royalruleta.s3.us-east-2.amazonaws.com/forceimpact/index.html"),
  },
  christmasmagic: {
    title: "Christmas Magic",
    nativeWidth: 1860,
    nativeHeight: 845,
    url: withPlayer("https://royalruleta.s3.us-east-2.amazonaws.com/christmasmagic/index.html"),
  },
  gamerzone: {
    title: "Gamer Zone",
    nativeWidth: 1860,
    nativeHeight: 845,
    url: withPlayer("https://gamerzoneroyal.s3.us-east-2.amazonaws.com/gamerzone/index.html"),
  },
  royalcats: {
    title: "Royal Cats",
    nativeWidth: 1860,
    nativeHeight: 845,
    url: withPlayer("https://royalcats.s3.us-east-2.amazonaws.com/royalcats/index.html"),
  },
  sweetfuturist: {
    title: "Sweet Futurist",
    nativeWidth: 1860,
    nativeHeight: 845,
    url: withPlayer("https://sweetfuturist.s3.us-east-2.amazonaws.com/sweetfuturist/index.html"),
  },
  chocolate: {
    title: "Chocolate Slot",
    nativeWidth: 2377,
    nativeHeight: 1080,
    url: withPlayer("https://royalruleta.s3.us-east-2.amazonaws.com/chocolate/index.html"),
  },
  gemaofgold: {
    title: "Gema of Gold",
    nativeWidth: 1920,
    nativeHeight: 1080,
    url: withPlayer("https://gemaofgold.s3.us-east-2.amazonaws.com/Gemaofgold/index.html"),
  },
};

// Solo se aceptan pedidos del lobby o de las slots (otros sitios no pueden mover el marco).
export const HUB_ORIGINS = new Set(
  [ROYAL_SLOTS_LOBBY, ...Object.values(HUB_SLOTS)].map((game) => new URL(game.url("x")).origin),
);
