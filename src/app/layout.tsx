import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { TabBar } from "@/components/TabBar";
import { InstallHint } from "@/components/InstallHint";
import { ClientOnly } from "@/components/ClientOnly";

export const metadata: Metadata = {
  title: "resolutions",
  description: "Make a resolution public. Keep it with other people.",
  appleWebApp: { capable: true, title: "resolutions", statusBarStyle: "black-translucent" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#111214", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=DM+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>
        <AuthProvider>
          <div className="mx-auto flex min-h-dvh max-w-[430px] flex-col">
            <ClientOnly>
              <main className="flex flex-1 flex-col gap-4 px-5 pt-5 pb-28">{children}</main>
              <InstallHint />
              <TabBar />
            </ClientOnly>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
