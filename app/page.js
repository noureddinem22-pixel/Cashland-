import Chat from "./chat-client.js";
import { getLegalConfig } from "../lib/legal/config.js";

export const dynamic = "force-dynamic";

export default function Home() {
  return <Chat showLegal={getLegalConfig().configured} />;
}
