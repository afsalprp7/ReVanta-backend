import { isIP } from "node:net";

/**
 * Cleans up an IP address so the same computer always looks the same.
 * Node sometimes writes IPv4 addresses as "::ffff:127.0.0.1"; we turn that into "127.0.0.1".
 */
export function cleanIp(ip: string): string {
  const trimmed = ip.trim();
  if (trimmed.startsWith("::ffff:") && isIP(trimmed.slice(7)) === 4) {
    return trimmed.slice(7);
  }
  return trimmed;
}

/**
 * Is this a valid entry for the admin IP list?
 * Accepts one address ("49.37.12.5", "::1") or a range ("49.37.12.0/24").
 */
export function isValidIpOrRange(value: string): boolean {
  const [address, prefix, extra] = value.split("/");
  if (extra !== undefined || !address) {
    return false;
  }

  const version = isIP(address);
  if (version === 0) {
    return false;
  }
  if (prefix === undefined) {
    return true;
  }

  // Range: the number after "/" must be 0-32 for IPv4, 0-128 for IPv6.
  if (!/^\d{1,3}$/.test(prefix)) {
    return false;
  }
  const bits = Number(prefix);
  const maxBits = version === 4 ? 32 : 128;
  return bits >= 0 && bits <= maxBits;
}
