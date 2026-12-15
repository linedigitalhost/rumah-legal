import fs from "node:fs";
import net from "node:net";
import path from "node:path";

// SMTP tiruan minimal untuk E2E: menerima email tanpa TLS/auth dan menulis satu baris JSON per email
// ke E2E_SMTP_LOG ({ to, subject, snippet }). Hanya mendengarkan di loopback; tidak meneruskan email.

export type CapturedEmail = { to: string[]; subject: string; snippet: string };

function decodeMimeWords(value: string): string {
  // RFC 2047: spasi di antara dua encoded-word yang berurutan bukan bagian dari teks.
  const joined = value.replace(/(\?=)\s+(?==\?)/g, "$1");
  return joined.replace(/=\?([^?]+)\?([bqBQ])\?([^?]*)\?=/g, (_match, _charset, enc, text) => {
    if (enc.toUpperCase() === "B") return Buffer.from(text, "base64").toString("utf8");
    const bytes = text
      .replace(/_/g, " ")
      .replace(/=([0-9A-Fa-f]{2})/g, (_m: string, hex: string) =>
        String.fromCharCode(Number.parseInt(hex, 16)),
      );
    return Buffer.from(bytes, "latin1").toString("utf8");
  });
}

function parseMessage(raw: string, to: string[]): CapturedEmail {
  const split = raw.indexOf("\r\n\r\n");
  const head = split === -1 ? raw : raw.slice(0, split);
  const body = split === -1 ? "" : raw.slice(split + 4);
  const unfolded = head.replace(/\r\n[ \t]+/g, " ");
  const subjectLine = unfolded.split("\r\n").find((line) => /^subject:/i.test(line)) ?? "";
  const subject = decodeMimeWords(subjectLine.replace(/^subject:\s*/i, "")).trim();
  const snippet = body.replace(/\s+/g, " ").trim().slice(0, 300);
  return { to, subject, snippet };
}

export function startMockSmtp(port: number, logPath: string): Promise<net.Server> {
  const file = path.resolve(logPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "");

  const server = net.createServer((socket) => {
    let buffer = "";
    let inData = false;
    let recipients: string[] = [];
    const reply = (line: string) => socket.write(`${line}\r\n`);

    reply("220 mock-smtp.e2e ESMTP");
    socket.on("data", (chunk) => {
      buffer += chunk.toString("latin1");
      while (true) {
        if (inData) {
          const end = buffer.indexOf("\r\n.\r\n");
          if (end === -1) return;
          const raw = Buffer.from(buffer.slice(0, end), "latin1")
            .toString("utf8")
            .replace(/\r\n\.\./g, "\r\n.");
          buffer = buffer.slice(end + 5);
          inData = false;
          fs.appendFileSync(file, `${JSON.stringify(parseMessage(raw, recipients))}\n`);
          recipients = [];
          reply("250 OK queued");
          continue;
        }
        const eol = buffer.indexOf("\r\n");
        if (eol === -1) return;
        const line = buffer.slice(0, eol);
        buffer = buffer.slice(eol + 2);
        const command = line.slice(0, 4).toUpperCase();
        if (command === "EHLO") {
          reply("250-mock-smtp.e2e");
          reply("250 8BITMIME");
        } else if (command === "HELO") reply("250 mock-smtp.e2e");
        else if (command === "MAIL") {
          recipients = [];
          reply("250 OK");
        } else if (command === "RCPT") {
          const match = /<([^>]*)>/.exec(line);
          if (match) recipients.push(match[1].toLowerCase());
          reply("250 OK");
        } else if (command === "DATA") {
          inData = true;
          reply("354 End data with <CR><LF>.<CR><LF>");
        } else if (command === "QUIT") {
          reply("221 Bye");
          socket.end();
          return;
        } else if (command === "RSET") {
          recipients = [];
          reply("250 OK");
        } else reply("250 OK");
      }
    });
    socket.on("error", () => socket.destroy());
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}
