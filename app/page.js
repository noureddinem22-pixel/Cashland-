import Chat from "./chat-client.js";
import { getLegalConfig } from "../lib/legal/config.js";

export const dynamic = "force-dynamic";

export const metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <Chat
      showLegal={getLegalConfig().configured}
      showCatalog={Boolean(process.env.CLIC_DINO_FEED_URL?.trim())}
    />
  );
}
