import { mutate, nextId } from "./db";

/**
 * MVP-транспорт уведомлений: сообщения складываются в outbox и видны в админке.
 * Подключение SMTP/мессенджеров — замена этой функции.
 */
export function sendMail(to: string, subject: string, body: string) {
  mutate((db) => {
    db.outbox.unshift({
      id: nextId("mail"),
      to,
      subject,
      body,
      createdAt: new Date().toISOString(),
    });
    if (db.outbox.length > 200) db.outbox.length = 200;
  });
  if (process.env.NODE_ENV !== "production") {
    console.log(`[mail] → ${to}: ${subject}`);
  }
}
