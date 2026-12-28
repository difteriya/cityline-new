import { MAX_MESSAGE } from "../../../../../../modules/chatbot/shared";
import { loadChat } from "../../../lib/chat";
import { clientKey, json, limited, readJson } from "../../../lib/chat-guard";
import { contact } from "../../../lib/content";
export async function POST(request: Request) {
  const body = (await readJson(request)) as { message?: unknown; id?: unknown } | null;
  if (!body) return json({ error: "Sorğu qəbul edilmədi." }, 400);
  if (limited(`chat:${clientKey(request)}`, 40, 60_000))
    return json({ error: "Çox sorğu göndərildi. Bir dəqiqə sonra yenidən yazın." }, 429);
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (typeof body.id !== "string" && (!message || message.length > MAX_MESSAGE))
    return json({ error: `Sualı ${MAX_MESSAGE} simvola qədər yazın.` }, 400);
  const chat = await loadChat().catch(() => null);
  if (!chat)
    return json({ error: `Köməkçi hazırda işləmir. Zəng edin: ${contact.phone}` }, 503);
  if (typeof body.id !== "string") return json(chat.bot.reply(message));
  const answer = chat.bot.replyById(body.id);
  return answer
    ? json(answer)
    : json({ error: "Bu mövzu artıq yoxdur. Sualınızı yazın." }, 404);
}
