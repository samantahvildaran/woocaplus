/** Canonical storage format for Iranian mobile numbers: 09XXXXXXXXX (ASCII). */
export function normalizeIranMobile(value: unknown): string {
  let phone = String(value ?? '')
    .trim()
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[^\d+]/g, '');

  if (phone.startsWith('+98')) phone = `0${phone.slice(3)}`;
  else if (phone.startsWith('0098')) phone = `0${phone.slice(4)}`;
  else if (phone.startsWith('98') && phone.length === 12)
    phone = `0${phone.slice(2)}`;
  else if (phone.startsWith('9') && phone.length === 10) phone = `0${phone}`;

  return /^09\d{9}$/.test(phone) ? phone : '';
}
