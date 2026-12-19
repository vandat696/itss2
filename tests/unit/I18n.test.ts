import { describe, expect, it } from "vitest";
import { createTranslator } from "@/shared/i18n/Translate";
import en from "@/shared/i18n/messages/en.json";
import ja from "@/shared/i18n/messages/ja.json";

describe("Michii localization", () => {
  it("defaults to Vietnamese and preserves content outside the catalogs", () => {
    expect(createTranslator("other")("Việc làm")).toBe("Việc làm");
    expect(createTranslator("ja")("Bosch Group")).toBe("Bosch Group");
    expect(createTranslator("en")("Mô tả riêng từ ứng viên")).toBe("Mô tả riêng từ ứng viên");
  });

  it("places dynamic values in the target language's order", () => {
    const t = createTranslator("ja");
    expect(t("2 / 5 cột mốc đã hoàn thành")).toBe("5件のうち2件のマイルストーンを達成");
    expect(t("Xem tin và ứng tuyển trên Bosch Careers")).toBe("求人を確認して応募（Bosch Careers）");
  });

  it("keeps both catalogs and their interpolation fields aligned", () => {
    expect(Object.keys(en)).toEqual(Object.keys(ja));
    const fields = (text: string) => text.match(/\{\d+\}/g)?.sort() ?? [];
    for (const [key, value] of Object.entries(en)) {
      expect(fields(value), key).toEqual(fields(key));
      expect(fields(ja[key as keyof typeof ja]), key).toEqual(fields(key));
    }
  });
});
