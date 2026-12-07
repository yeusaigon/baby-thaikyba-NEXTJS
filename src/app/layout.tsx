import "./globals.css";
import "./responsive.css";
import { Metadata } from "next";
import Script from "next/script";

export const metadata: Metadata = {
  title: "ThaiKyPro - Trợ lý thai sản thông minh",
  description: "Hành trình 40 tuần hạnh phúc cùng mẹ và bé yêu. Ứng dụng theo dõi và nhắc nhở mốc thai kỳ.",
  manifest: "/manifest.json",
  icons: {
    icon: "/logo.png"
  }
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const isProd = process.env.NODE_ENV === "production";

  return (
    <html lang="vi" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {children}
        <Script id="register-service-worker" strategy="afterInteractive">
          {isProd
            ? `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(function(reg) {
                    console.log('ServiceWorker registered with scope: ', reg.scope);
                  }).catch(function(err) {
                    console.error('ServiceWorker registration failed: ', err);
                  });
                });
              }
            `
            : `
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistrations().then(function(regs) {
                  regs.forEach(function(reg) { reg.unregister(); });
                });
              }
              if ('caches' in window) {
                caches.keys().then(function(keys) {
                  keys.forEach(function(k) {
                    if (k.indexOf('thaiky-') === 0) caches.delete(k);
                  });
                });
              }
            `}
        </Script>
      </body>
    </html>
  );
}
