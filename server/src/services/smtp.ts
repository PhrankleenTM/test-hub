// minimal smtp client, no extra libraries
import net from 'node:net';
import tls from 'node:tls';

type Reply = {
  code: number;
  text: string;
};

// reads one full smtp reply
function readReply(socket: net.Socket): Promise<Reply> {
  return new Promise((resolve, reject) => {
    let buffer = '';

    function cleanup() {
      socket.off('data', onData);
      socket.off('error', onError);
      socket.off('close', onClose);
    }

    function onData(chunk: Buffer) {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\r\n');
      buffer = lines.pop() ?? '';
      const last = lines[lines.length - 1];

      // a reply ends with "250 " and continues with "250-"
      if (last && /^\d{3} /.test(last)) {
        cleanup();
        resolve({ code: Number(last.slice(0, 3)), text: lines.join('\n') });
      }
    }

    function onError(error: Error) {
      cleanup();
      reject(error);
    }

    function onClose() {
      cleanup();
      reject(new Error('SMTP connection closed'));
    }

    socket.on('data', onData);
    socket.once('error', onError);
    socket.once('close', onClose);
  });
}

// sends one command and checks the reply code
async function command(
  socket: net.Socket,
  line: string,
  expected: number[],
  label?: string
): Promise<Reply> {
  socket.write(line + '\r\n');
  const reply = await readReply(socket);
  if (!expected.includes(reply.code)) {
    // never print auth secrets
    throw new Error(`SMTP ${label || line.split(' ')[0]} failed: ${reply.text}`);
  }
  return reply;
}

// waits for the socket to be ready
function waitForConnect(socket: net.Socket, event: 'connect' | 'secureConnect') {
  return new Promise<void>((resolve, reject) => {
    socket.once(event, resolve);
    socket.once('error', reject);
  });
}

type SmtpOptions = {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  to: string;
  subject: string;
  html: string;
};

// splits "Name <email>" into a header and a bare address
function parseFrom(from: string) {
  const match = from.match(/<([^>]+)>/);
  const address = (match ? match[1] : from).trim();
  const name = match ? from.slice(0, match.index).trim().replace(/^"|"$/g, '') : '';
  return { header: name ? `"${name}" <${address}>` : address, address };
}

// sends one html email over smtp
export async function sendSmtpMail(options: SmtpOptions) {
  const sender = parseFrom(options.from);
  const secure = options.port === 465;
  let socket: net.Socket = secure
    ? tls.connect({ host: options.host, port: options.port, servername: options.host })
    : net.connect({ host: options.host, port: options.port });

  await waitForConnect(socket, secure ? 'secureConnect' : 'connect');

  try {
    await readReply(socket);

    let ehlo = await command(socket, 'EHLO testhub', [250]);

    // upgrade to tls on port 587 style servers
    if (!secure && /STARTTLS/i.test(ehlo.text)) {
      await command(socket, 'STARTTLS', [220]);
      socket = tls.connect({ socket, servername: options.host });
      await waitForConnect(socket, 'secureConnect');
      ehlo = await command(socket, 'EHLO testhub', [250]);
    }

    if (options.user && options.pass) {
      await command(socket, 'AUTH LOGIN', [334]);
      await command(socket, Buffer.from(options.user).toString('base64'), [334], 'AUTH user');
      await command(socket, Buffer.from(options.pass).toString('base64'), [235], 'AUTH password');
    }

    await command(socket, `MAIL FROM:<${sender.address}>`, [250]);
    await command(socket, `RCPT TO:<${options.to}>`, [250, 251]);
    await command(socket, 'DATA', [354]);

    const message = [
      `From: ${sender.header}`,
      `To: ${options.to}`,
      `Subject: ${options.subject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=UTF-8',
      '',
      options.html,
    ]
      .join('\r\n')
      .replace(/^\./gm, '..');

    await command(socket, `${message}\r\n.`, [250]);
    await command(socket, 'QUIT', [221]);
  } finally {
    socket.end();
  }
}
