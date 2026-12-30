export interface ScanResult {
  isBlocked: boolean;
  reason: string | null;
}

const PATTERNS: { name: string; regex: RegExp }[] = [
  { name: 'Phone Number', regex: /(\+91[\-\s]?)?[6-9]\d{9}|\b\d{3}[\s\-]?\d{3}[\s\-]?\d{4}\b/i },
  { name: 'UPI / GPay ID', regex: /\b[\w.\-]+@(okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|paytm|upi)\b/i },
  { name: 'Contact Keyword', regex: /\b(whatsapp|gpay|google pay|phonepe|telegram|insta|instagram|call me|text me|number kudu|call pannu|dm pannu)\b/i },
  { name: 'External Link / Email', regex: /(https?:\/\/|www\.|[\w.\-]+@[\w.\-]+\.\w{2,})/i },
];

export function scanMessageForBypass(text: string): ScanResult {
  for (const { name, regex } of PATTERNS) {
    if (regex.test(text)) {
      return {
        isBlocked: true,
        reason: `Detected unauthorized ${name}`,
      };
    }
  }
  return { isBlocked: false, reason: null };
}