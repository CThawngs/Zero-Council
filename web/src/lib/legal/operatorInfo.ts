/**
 * Truthful operator, merchant, and data-protection contact metadata for Vietnam (Decree 52/2013/NĐ-CP,
 * Decree 85/2021/NĐ-CP, Decree 13/2023/NĐ-CP, Consumer Protection Law 2023) and international
 * disclosures (GDPR Art. 13, CCPA).
 *
 * Unverified registration fields (tax code, street address, phone, MoIT portal URL) are read from
 * `NEXT_PUBLIC_OPERATOR_*` environment variables so zero fabricated numbers ever ship in code,
 * while setting the env vars on Vercel activates full corporate disclosures immediately.
 */

export interface OperatorDisclosure {
  brandName: string;
  legalEntityName: string | null;
  taxId: string | null;
  legalRepresentative: string | null;
  registeredAddress: string | null;
  supportPhone: string | null;
  supportEmail: string;
  moitBadgeUrl: string | null;
}

const cleanPublicEnv = (value: string | undefined): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

export const getOperatorDisclosure = (): OperatorDisclosure => ({
  brandName: 'Zero Council',
  legalEntityName: cleanPublicEnv(process.env.NEXT_PUBLIC_OPERATOR_LEGAL_NAME),
  taxId: cleanPublicEnv(process.env.NEXT_PUBLIC_OPERATOR_TAX_ID),
  legalRepresentative: cleanPublicEnv(process.env.NEXT_PUBLIC_OPERATOR_REPRESENTATIVE),
  registeredAddress: cleanPublicEnv(process.env.NEXT_PUBLIC_OPERATOR_ADDRESS),
  supportPhone: cleanPublicEnv(process.env.NEXT_PUBLIC_OPERATOR_PHONE),
  supportEmail:
    cleanPublicEnv(process.env.NEXT_PUBLIC_OPERATOR_EMAIL) ?? 'nguyenchithang2804@gmail.com',
  moitBadgeUrl: cleanPublicEnv(process.env.NEXT_PUBLIC_OPERATOR_MOIT_URL),
});
