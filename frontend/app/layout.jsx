import { Geist } from "next/font/google"
import "./globals.css";

const geist = Geist({ 
  subsets: ['latin']
});

// Fonte de destaque (títulos, números e marca), no estilo de placar de cassino


import "../public/template/css/sb-admin-2.min.css";
import "./fontawesome";
// O tema precisa vir DEPOIS do sb-admin-2 para conseguir sobrescrever as cores dele
import "./lupus-theme.css";
import "./jogo.css";
import { UsuarioProvider } from "./context/userContext";
import { Toaster } from "react-hot-toast";

export const metadata = {
  title: "Lupus 21 | Plataforma de BlackJack",
  description: "Jogo de Cassino, teste a sua sorte!",
  icons: {
    icon: "/img/logo.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" >
      <head>
        <script src="/template/js/jquery.min.js" ></script>
        <script src="/template/js/bootstrap.bundle.min.js"></script>
        <link rel="shortcut icon" href="/logo.png" type="image/x-icon" />
      </head>
      <body className={`${geist.className}`}>
        <UsuarioProvider><Toaster />{children}</UsuarioProvider>
      </body>
    </html>
  );
}
