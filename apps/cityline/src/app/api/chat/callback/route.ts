import {
  saveCallback,
  validateCallback,
} from "../../../../../../../modules/chatbot/callback-store";
import { callbackFile, loadChat } from "../../../../lib/chat";
import { clientKey, json, limited, readJson } from "../../../../lib/chat-guard";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const file = callbackFile();
  const body = await readJson(request);
  if (!body) return json({ error: "Sorğu qəbul edilmədi." }, 400);
  if (limited(`callback:${clientKey(request)}`, 5, 600_000))
    return json({ error: "Çox sorğu göndərildi. Bir qədər sonra yenidən cəhd edin." }, 429);
  const chat = await loadChat().catch(() => null);
  if (!file || !chat?.settings.callbackEnabled)
    return json({ error: "Geri zəng sorğusu hazırda qəbul edilmir." }, 503);
  const result = validateCallback(body);
  if (!result.ok) return json({ error: result.error }, 422);
  try {
    await saveCallback(file, result.value);
    return json({ ok: true });
  } catch {
    return json({ error: "Sorğunuz saxlanmadı. Yenidən cəhd edin və ya zəng edin." }, 500);
  }
}
