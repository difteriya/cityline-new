// Small enough for the browser; the knowledge base and matcher stay on the server.
export interface Chip {
  id: string;
  label: string;
}
export interface Reply {
  id: string;
  text: string;
  link?: { href: string; label: string };
  chips?: Chip[];
  callback?: { needsAddress: boolean };
}
export const MAX_MESSAGE = 500;
/** What the browser needs to draw the widget. */
export interface WidgetConfig {
  name: string;
  subtitle: string;
  greeting: string;
  buttonLabel: string;
  callbackSuccess: string;
  leftSide: boolean;
  headerColor: string;
  buttonColor: string;
  botBubbleColor: string;
  userBubbleColor: string;
  startChips: Chip[];
}
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
/** Editors choose only backgrounds; text stays readable on any of them. */
export const textOn = (background: string) =>
  contrast(background, "#ffffff") >= contrast(background, "#111111") ? "#ffffff" : "#111111";
export const linkOnWhite = (color: string) =>
  contrast(color, "#ffffff") >= 4.5 ? color : "#111111";
/** Accepts +994501234567, 994501234567, 0501234567 and 501234567. */
export function normalizePhone(value: string): string | null {
  const digits = value.replace(/\D/g, "").replace(/^00/, "");
  const local = digits.replace(/^994/, "").replace(/^0/, "");
  return /^[1-9]\d{8}$/.test(local) ? `+994${local}` : null;
}
export function findPhone(message: string): string | null {
  for (const part of message.match(/\+?\d[\d\s()-]{7,}\d/g) ?? []) {
    const phone = normalizePhone(part);
    if (phone) return phone;
  }
  return null;
}
