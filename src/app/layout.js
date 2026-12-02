import "./globals.css";

export const metadata = {
  title: "DAHKA Chatbot",
  description: "Assistant conversationnel DAHKA en francais et en darija algerienne.",
  robots: { index: false, follow: false }
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}