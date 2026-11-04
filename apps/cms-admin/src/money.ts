export function aznToMinor(input: string): string | undefined {
  if (!/^\d+(?:[.,]\d{0,2})?$/.test(input)) return undefined;
  const [whole, fraction = ""] = input.replace(",", ".").split(".");
  const amount = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  return amount <= 100000000n ? String(amount) : undefined;
}
export function minorToAzn(value: unknown): string {
  return typeof value === "string" && /^\d+$/.test(value)
    ? String(Number(value) / 100)
    : "";
}
