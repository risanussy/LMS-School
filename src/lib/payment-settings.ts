export type PaymentVAAccount = {
  id: string;
  bank_name: string;
  account_number: string;
  account_holder: string;
  enabled: boolean;
};

export type PaymentEWallet = {
  id: string;
  provider_name: string;
  account_number: string;
  account_holder: string;
  enabled: boolean;
};

export type PaymentQRISConfig = {
  enabled: boolean;
  merchant_name: string;
  nmid: string;
  image_url: string;
  payload: string;
};

export type PaymentSettings = {
  is_configured: boolean;
  qris: PaymentQRISConfig;
  va_accounts: PaymentVAAccount[];
  ewallets: PaymentEWallet[];
  notes: string;
  updated_at?: string | null;
};

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  is_configured: false,
  qris: {
    enabled: true,
    merchant_name: "ION EDU",
    nmid: "",
    image_url: "",
    payload: "",
  },
  va_accounts: [
    { id: "bca", bank_name: "BCA", account_number: "", account_holder: "", enabled: true },
    { id: "mandiri", bank_name: "Mandiri", account_number: "", account_holder: "", enabled: true },
    { id: "bni", bank_name: "BNI", account_number: "", account_holder: "", enabled: true },
    { id: "bri", bank_name: "BRI", account_number: "", account_holder: "", enabled: true },
  ],
  ewallets: [
    { id: "gopay", provider_name: "GoPay", account_number: "", account_holder: "", enabled: true },
    { id: "ovo", provider_name: "OVO", account_number: "", account_holder: "", enabled: true },
    { id: "dana", provider_name: "DANA", account_number: "", account_holder: "", enabled: true },
    { id: "shopeepay", provider_name: "ShopeePay", account_number: "", account_holder: "", enabled: true },
  ],
  notes: "",
};

export function deterministicDigits(seed: string, length: number): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let out = "";
  let current = Math.abs(hash);
  for (let i = 0; i < length; i += 1) {
    current = Math.abs(Math.imul(current ^ (i + 31), 1103515245) + 12345);
    out += String(current % 10);
  }
  return out;
}

export function formatSpacedDigits(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d{8,}$/.test(trimmed)) {
    return trimmed.replace(/(\d{4})(?=\d)/g, "$1 ");
  }
  return trimmed;
}

export function safePaymentImageUrl(raw: string): string {
  const u = (raw || "").trim();
  if (!u || u.includes("..") || u.includes("\\")) return "";
  if (u.startsWith("/uploads/payment/") || u.startsWith("https://") || u.startsWith("http://")) {
    return u;
  }
  return "";
}
