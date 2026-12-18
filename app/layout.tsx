import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./components.css";
import { StoreProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";
import { MessagesProvider } from "@/lib/messages/store";

export const metadata: Metadata = {
  title: "VarsityKe — Campus social & chat",
  description:
    "VarsityKe connects university students across Kenya on the same course, same campus, and across campuses.",
  applicationName: "VarsityKe",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeScript = `
(function(){
  try {
    var t = localStorage.getItem('varsityke.theme');
    if (t !== 'light' && t !== 'dark') t = 'dark';
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <StoreProvider>
          <MessagesProvider>
            <AppShell>{children}</AppShell>
          </MessagesProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
