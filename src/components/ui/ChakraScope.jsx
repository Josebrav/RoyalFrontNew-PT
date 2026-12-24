import { ChakraProvider } from "@chakra-ui/react";

// Chakra UI solo donde se usa (pantalla de juego, RoyalStore, cerrar sesión, favorito). Antes el
// ChakraProvider envolvía todo el sitio en main.jsx y metía Chakra + framer-motion en el JavaScript
// de todas las páginas. Sin reset ni estilos globales: el resto del sitio lo estiliza Tailwind
// (los pocos estilos globales de Chakra que se notaban están copiados en index.css).
export default function ChakraScope({ children }) {
  return (
    <ChakraProvider resetCSS={false} disableGlobalStyle>
      {children}
    </ChakraProvider>
  );
}
