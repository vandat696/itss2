import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { appLocale, localeCookie } from "@/shared/i18n/Locale";

export default getRequestConfig(async () => ({
  locale: appLocale((await cookies()).get(localeCookie)?.value),
  timeZone: "Asia/Ho_Chi_Minh",
  messages: {},
}));
