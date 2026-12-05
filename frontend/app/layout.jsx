import { Geist } from "next/font/google"
import "./globals.css";

const geist = Geist({ 
  subsets: ['latin']
});

import "../public/template/css/sb-admin-2.min.css";
import "../public/template/css/fontawesome-free/css/all.min.css";

export const metadata = {
  title: "Lupus 21",
  description: "Jogo de Cassino, teste a sua sorte!",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" >
      <head>
        <script src="/template/js/jquery.min.js" ></script>
        <script src="/template/js/bootstrap.bundle.min.js"></script>
        <script src="/template/js/sb-admin-2.min.js"></script>
      </head>
      <body className={geist.className}>
        {children}
      </body>
    </html>
  );
}
