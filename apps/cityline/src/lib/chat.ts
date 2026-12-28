import { chatAnswers, chatSettings } from "../../../../modules/chatbot/content";
import { createBot } from "../../../../modules/chatbot/engine";
import type { WidgetConfig } from "../../../../modules/chatbot/shared";
import { getContentSnapshot, siteSettings, type ContentSnapshot } from "./repository";
/** Builds the bot from published CMS content; null when it is switched off. */
export function chatFrom(snapshot: ContentSnapshot, storeAvailable: boolean) {
  const settings = chatSettings(snapshot.entries);
  const answers = chatAnswers(snapshot.entries);
  if (!settings || !answers.length) return null;
  const bot = createBot({
    answers,
    startAnswers: settings.startAnswers,
    tariffs: snapshot.tariffs,
    phone: siteSettings(snapshot).phone,
    callbackAvailable: storeAvailable && settings.callbackEnabled,
  });
  return { settings, bot };
}
export const callbackFile = () => process.env.CITYLINE_CHAT_CALLBACK_FILE;
export const loadChat = async () =>
  chatFrom(await getContentSnapshot(), Boolean(callbackFile()));
export async function chatWidgetConfig(): Promise<WidgetConfig | null> {
  try {
    const chat = await loadChat();
    if (!chat) return null;
    const { startAnswers: _, callbackEnabled: __, ...visible } = chat.settings;
    return { ...visible, startChips: chat.bot.startChips };
  } catch {
    return null; // The page itself reports a CMS outage.
  }
}
