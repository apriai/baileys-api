import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// bunfig mocks @whiskeysockets/baileys for the rest of the suite, so these
// checks read the installed (and patched) package files from disk.
const baileysRoot = join(
  import.meta.dir,
  "../../node_modules/@whiskeysockets/baileys",
);

function readBaileysFile(relativePath: string): string {
  return readFileSync(join(baileysRoot, relativePath), "utf8");
}

describe("Baileys 7.0.0-rc13 patch", () => {
  it("does not announce presence on a creds.update without a push name", () => {
    const socketJs = readBaileysFile("lib/Socket/socket.js");

    // Partial credential updates omit `me`. The unpatched handler compared
    // creds.me.name to undefined and sent <presence name={undefined}/>, which
    // the encoder writes as a bare <presence/>. WhatsApp treats that as
    // available, so the phone stops getting push notifications.
    expect(socketJs).toContain("if (name && creds.me?.name !== name)");
    expect(socketJs).not.toContain("if (creds.me?.name !== name)");
    expect(socketJs).toContain("attrs: { name }");
  });

  it("keeps the earlier socket, receipt, and media patches", () => {
    const socketJs = readBaileysFile("lib/Socket/socket.js");
    const messagesRecvJs = readBaileysFile("lib/Socket/messages-recv.js");
    const websocketJs = readBaileysFile("lib/Socket/Client/websocket.js");
    const messagesJs = readBaileysFile("lib/Utils/messages.js");
    const linkPreviewJs = readBaileysFile("lib/Utils/link-preview.js");

    expect(socketJs).toContain("if (!ws.isOpen)");
    expect(messagesRecvJs).toContain("handleStatus");
    expect(messagesRecvJs).toContain("requestedPlaceholderResends");
    expect(websocketJs).toContain(
      "const events = ['close', 'error', 'message', 'open', 'ping', 'pong']",
    );
    expect(messagesJs).toContain(
      "uploadData.waveform = await getAudioWaveform(options.waveformProxy || originalFilePath, logger)",
    );
    expect(linkPreviewJs).toContain("getYouTubeLinkPreview");
  });
});
