import "./globals.css";

export const metadata = {
  title: "DAHKA Chatbot",
  description:
    "Assistant conversationnel DAHKA en français et en darija algérienne.",
  robots: { index: false, follow: false },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#08111f",
  colorScheme: "dark",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
