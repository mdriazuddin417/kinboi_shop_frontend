import Script from "next/script";
import { indexable } from "./data";
import "./style.css";
export const metadata = {
  robots: { index: indexable, follow: indexable },
  title: "Kinboi | Gadgets Bangladesh",
  description:
    "Shop audio, wearables, power and everyday tech with cash on delivery across Bangladesh.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default" as const,
    title: "Kinboi",
  },
  icons: {
    apple: "/app-180.png",
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Script
          id="google-tag-src"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-5FKHJL2P"
          strategy="beforeInteractive"
        />
        <Script id="google-tag-init" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
        </Script>
        {children}
      </body>
    </html>
  );
}
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#101c34",
};
