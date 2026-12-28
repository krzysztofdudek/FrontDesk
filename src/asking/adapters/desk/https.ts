import { ask, type Limits } from '../../../careful/asks.ts';
import { isMoment } from '../../../shared/domain/moment.ts';
import type { DeskLine, Unheard } from '../../ports/desk.ts';

/** So long a desk may take to say that it is up. It lies in the same private network, and an agent waits. */
const UP_MS = 5000;

/** Node names what failed: for a name what the network said of it, for a certificate the word of OpenSSL, such as DEPTH_ZERO_SELF_SIGNED_CERT, CERT_HAS_EXPIRED or ERR_TLS_CERT_ALTNAME_INVALID. */
function lostBy(error: unknown): Exclude<Unheard, 'could not ask'> | null {
  const code = String((error as { code?: unknown } | null)?.code);
  return code === 'ENOTFOUND' || code === 'EAI_AGAIN' ? 'no such name' : /CERT|^UNABLE_TO_VERIFY/.test(code) ? 'unknown certificate' : null;
}

export const deskAt = (limits: Limits) => (address: string): DeskLine => ({
  async health(isOnce = false) {
    /** Null where nothing came, so it is worth one more try. */
    const asks = async () => {
      try {
        const { status, whole, bytes } = await ask(`${address}/health`, {}, { ...limits, limitMs: Math.min(UP_MS, limits.limitMs) });
        const said: { at?: unknown } | null = status === 200 && whole ? JSON.parse(new TextDecoder().decode(bytes)) : null;
        return isMoment(said?.at) ? { at: said.at } : 'could not ask';
      } catch (error) { return error instanceof SyntaxError ? 'could not ask' : lostBy(error); }
    };
    /** Each try has the whole time, for a desk on a loaded computer answers late and is not silent. */
    return await asks() ?? (isOnce ? null : await asks()) ?? 'could not ask';
  },
  async send(door, { headers, body }) {
    try {
      const { status, whole, bytes } = await ask(`${address}/${door.replace('-', '/')}`, headers, limits, body);
      return whole ? { status, bytes } : 'could not ask';
    } catch { return 'could not ask'; }
  },
});
