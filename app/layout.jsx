import "./globals.css";

export const metadata = {
  title: "Dev Suite — Tracker · OSS Pulse · Mock API",
  description:
    "One Next.js app, three tools: internship tracker, GitHub contribution dashboard, and a zero-config mock REST/GraphQL server with admin UI.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&family=Syne:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
        {children}
      </body>
    </html>
  );
}
