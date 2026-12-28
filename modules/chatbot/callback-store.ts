import { randomUUID } from "node:crypto";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { normalizePhone } from "./shared";
export interface CallbackRequest {
  name: string;
  phone: string;
  address?: string;
  topic?: string;
}
export type Validation =
  | { ok: true; value: CallbackRequest }
  | { ok: false; error: string };
export function validateCallback(input: unknown): Validation {
  const data = (input ?? {}) as Record<string, unknown>;
  const text = (key: string, max: number) =>
    typeof data[key] === "string"
      ? (data[key] as string).replace(/\s+/g, " ").trim().slice(0, max)
      : "";
  const name = text("name", 80);
  if (!/\p{L}{2}/u.test(name)) return { ok: false, error: "Adınızı yazın." };
  const phone = normalizePhone(text("phone", 30));
  if (!phone)
    return { ok: false, error: "Nömrəni belə yazın: 050 123 45 67." };
  const topic = text("topic", 40);
  return {
    ok: true,
    value: {
      name,
      phone,
      address: text("address", 200) || undefined,
      topic: /^[\w-]+$/.test(topic) ? topic : undefined,
    },
  };
}
/** Local development store. Production needs the CMS/e-mail destination and a retention rule. */
export async function saveCallback(file: string, request: CallbackRequest) {
  const record = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    ...request,
  };
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(file, JSON.stringify(record) + "\n", { mode: 0o600 });
  return record.id;
}
