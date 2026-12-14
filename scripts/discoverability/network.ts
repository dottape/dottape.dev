import { Resolver } from 'node:dns/promises';
import { connect } from 'node:tls';

export async function dns(host: string) {
  const resolver = new Resolver({ timeout: 3000, tries: 2 });
  const result = await Promise.allSettled([
    resolver.resolve4(host), resolver.resolve6(host), resolver.resolveCname(host),
  ]);
  return Object.fromEntries(result.map((answer, i) => [['A', 'AAAA', 'CNAME'][i],
    answer.status === 'fulfilled' ? answer.value : answer.reason.code ?? 'unavailable']));
}

export function certificate(url: URL, timeout: number) {
  return new Promise<{ issuer: string; validTo: string; daysLeft: number; protocol: string | null }>((resolve, reject) => {
    const socket = connect({ host: url.hostname, port: Number(url.port || 443), servername: url.hostname, rejectUnauthorized: true });
    const timer = setTimeout(() => socket.destroy(Error('TLS timeout')), timeout);
    socket.once('close', () => clearTimeout(timer));
    socket.once('error', reject);
    socket.once('secureConnect', () => {
      const cert = socket.getPeerCertificate();
      resolve({
        issuer: String(cert.issuer.CN), validTo: cert.valid_to, protocol: socket.getProtocol(),
        daysLeft: Math.floor((Date.parse(cert.valid_to) - Date.now()) / 86_400_000),
      });
      socket.destroy();
    });
  });
}
