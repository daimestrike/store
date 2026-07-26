/**
 * Базовый адрес сайта для канонических ссылок, sitemap и robots.
 * На проде задаётся переменной SITE_URL, домен по умолчанию — store-rbs.ru.
 */
export const SITE_URL =
  process.env.SITE_URL ??
  (process.env.NODE_ENV === "production" ? "https://store-rbs.ru" : "http://localhost:3000");
