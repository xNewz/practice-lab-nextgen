/**
 * Pure TypeScript Thai PromptPay EMVCo QR Code Payload Generator
 * Follows Bank of Thailand / EMVCo Merchant-Presented QR specification (Tag 29, AID A000000677010111)
 * with CRC-16/CCITT-FALSE checksum.
 */

function formatTLV(tag: string, value: string): string {
  const len = value.length.toString().padStart(2, "0");
  return `${tag}${len}${value}`;
}

export function crc16CcittFalse(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function sanitizePromptPayTarget(rawTarget: string): string {
  return rawTarget.replace(/[^0-9]/g, "");
}

/**
 * Generate a standard Thai PromptPay QR payload string.
 * Supports:
 *  - 10-digit Thai mobile number (e.g. 0812345678)
 *  - 13-digit National ID / Tax ID
 *  - 15-digit e-Wallet ID
 */
export function generatePromptPayPayload(
  rawTarget: string,
  amount?: number
): string | null {
  const target = sanitizePromptPayTarget(rawTarget);
  if (!target) return null;

  let targetSubTag: string;
  let formattedTarget: string;

  if (target.length === 10 && target.startsWith("0")) {
    // Mobile number: 0066 + 9 digits without leading 0
    targetSubTag = "01";
    formattedTarget = `0066${target.slice(1)}`;
  } else if (target.length === 13) {
    // National ID / Tax ID
    targetSubTag = "02";
    formattedTarget = target;
  } else if (target.length === 15) {
    // e-Wallet ID
    targetSubTag = "03";
    formattedTarget = target;
  } else {
    return null;
  }

  const merchantInfo =
    formatTLV("00", "A000000677010111") +
    formatTLV(targetSubTag, formattedTarget);

  const hasAmount =
    typeof amount === "number" && Number.isFinite(amount) && amount > 0;

  const parts = [
    formatTLV("00", "01"), // Payload Format Indicator
    formatTLV("01", hasAmount ? "12" : "11"), // 12 = Dynamic (with amount), 11 = Static
    formatTLV("29", merchantInfo), // PromptPay Merchant Account Info
    formatTLV("58", "TH"), // Country Code
    formatTLV("53", "764"), // Currency Code (THB)
  ];

  if (hasAmount) {
    parts.push(formatTLV("54", amount.toFixed(2)));
  }

  const payloadWithoutCrc = `${parts.join("")}6304`;
  const crc = crc16CcittFalse(payloadWithoutCrc);
  return `${payloadWithoutCrc}${crc}`;
}

export function formatPromptPayDisplay(rawTarget: string): string {
  const digits = sanitizePromptPayTarget(rawTarget);
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 13) {
    return `${digits.slice(0, 1)}-${digits.slice(1, 5)}-${digits.slice(5, 10)}-${digits.slice(10, 12)}-${digits.slice(12)}`;
  }
  return rawTarget;
}
