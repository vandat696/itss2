import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { createTranslator } from "@/shared/i18n/Translate";
import en from "@/shared/i18n/messages/en.json";
import ja from "@/shared/i18n/messages/ja.json";

const vietnameseChars = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ]/;

function walkTsFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkTsFiles(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function extractTranslatableLiterals(node: ts.Expression, out: { text: string; template: boolean }[]) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    out.push({ text: node.text, template: false });
  } else if (ts.isTemplateExpression(node)) {
    let raw = node.head.text;
    let index = 0;
    for (const span of node.templateSpans) {
      raw += `{${index++}}` + span.literal.text;
    }
    out.push({ text: raw, template: true });
  } else if (ts.isConditionalExpression(node)) {
    extractTranslatableLiterals(node.whenTrue, out);
    extractTranslatableLiterals(node.whenFalse, out);
  } else if (ts.isParenthesizedExpression(node)) {
    extractTranslatableLiterals(node.expression, out);
  } else if (
    ts.isBinaryExpression(node) &&
    (node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken ||
      node.operatorToken.kind === ts.SyntaxKind.BarBarToken)
  ) {
    extractTranslatableLiterals(node.left, out);
    extractTranslatableLiterals(node.right, out);
  }
}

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
    expect(
      t("Lịch trên hiển thị 1 ca cố định bắt buộc; 2 buổi còn lại linh hoạt sắp xếp theo lịch học của bạn (tổng 3 buổi/tuần)."),
    ).toBe("上のスケジュールには必須の固定シフト1コマを表示しています。残りの2コマは授業予定に合わせて柔軟に調整できます（合計週3コマ）。");
    expect(
      createTranslator("en")(
        "Lịch trên hiển thị 1 ca cố định bắt buộc; 2 buổi còn lại linh hoạt sắp xếp theo lịch học của bạn (tổng 3 buổi/tuần).",
      ),
    ).toBe(
      "The schedule above shows 1 required fixed shift(s); the remaining 2 shift(s) can be arranged flexibly around your class schedule (3 shifts per week total).",
    );
  });

  it("translates nested catalog values inside interpolated strings and weekday labels", () => {
    const jaT = createTranslator("ja");
    const enT = createTranslator("en");
    expect(jaT("So sánh hai bản đối chiếu (Chưa xác định → 80%), ghi nhận 1 tiêu chí mới đáp ứng.")).toBe(
      "比較結果（未判定 → 80%）で、新たに満たした条件が1件ありました。",
    );
    expect(jaT('React là yêu cầu bắt buộc của vị trí "Thực tập sinh Frontend" nhưng chưa xuất hiện trong hồ sơ hiện tại.')).toBe(
      "Reactは「フロントエンドインターン」の必須条件ですが、現在のプロフィールに記載されていません。",
    );
    expect(jaT("Thứ 4 · 13:30–17:30")).toBe("水曜日 · 13:30–17:30");
    expect(enT("Thứ 4 · 13:30–17:30")).toBe("Wednesday · 13:30–17:30");
    expect(jaT("Ca làm Thứ 4 13:30–17:30 bị trùng với lịch học Thứ 4 14:00–16:00.")).toBe(
      "勤務シフト水曜日 13:30–17:30が授業水曜日 14:00–16:00と重複しています。",
    );
  });

  it("keeps both catalogs and their interpolation fields aligned", () => {
    expect(Object.keys(en)).toEqual(Object.keys(ja));
    const fields = (text: string) => text.match(/\{\d+\}/g)?.sort() ?? [];
    for (const [key, value] of Object.entries(en)) {
      expect(fields(value), key).toEqual(fields(key));
      expect(fields(ja[key as keyof typeof ja]), key).toEqual(fields(key));
    }
  });

  it("covers every literal t(...) call and leaves no unwrapped Vietnamese JSX text", () => {
    const jaT = createTranslator("ja");
    const enT = createTranslator("en");
    const root = process.cwd();
    const files = [...walkTsFiles(path.join(root, "frontend")), ...walkTsFiles(path.join(root, "src"))];
    const missingJa: string[] = [];
    const missingEn: string[] = [];
    const unwrappedJsx: string[] = [];

    for (const file of files) {
      const rel = path.relative(root, file);
      const source = fs.readFileSync(file, "utf8");
      const sf = ts.createSourceFile(
        file,
        source,
        ts.ScriptTarget.Latest,
        true,
        file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      );

      const lineOf = (pos: number) => sf.getLineAndCharacterOfPosition(pos).line + 1;

      const visit = (node: ts.Node) => {
        if (
          ts.isCallExpression(node) &&
          ts.isIdentifier(node.expression) &&
          node.expression.text === "t" &&
          node.arguments.length >= 1
        ) {
          const literals: { text: string; template: boolean }[] = [];
          extractTranslatableLiterals(node.arguments[0], literals);
          for (const item of literals) {
            const trimmed = item.text.trim();
            if (!trimmed || /^\{\d+\}$/.test(trimmed)) continue;
            const sample = item.template ? item.text.replace(/\{\d+\}/g, "SAMPLE") : item.text;
            const key = sample.trim().replace(/\s+/gu, " ");
            if (jaT(sample) === sample && !Object.hasOwn(ja, key)) {
              missingJa.push(`${rel}:${lineOf(node.getStart())} -> ${item.text}`);
            }
            if (enT(sample) === sample && !Object.hasOwn(en, key)) {
              missingEn.push(`${rel}:${lineOf(node.getStart())} -> ${item.text}`);
            }
          }
        }

        if (ts.isJsxText(node)) {
          const text = node.getText(sf).trim();
          if (text && vietnameseChars.test(text)) {
            unwrappedJsx.push(`${rel}:${lineOf(node.getStart())} -> ${text}`);
          }
        }

        if (ts.isJsxAttribute(node) && node.initializer && ts.isStringLiteral(node.initializer)) {
          const text = node.initializer.text.trim();
          if (text && vietnameseChars.test(text)) {
            const opening = node.parent?.parent;
            const tagName =
              opening && (ts.isJsxOpeningElement(opening) || ts.isJsxSelfClosingElement(opening))
                ? opening.tagName.getText(sf)
                : "";
            if (/^[a-z]/.test(tagName)) {
              unwrappedJsx.push(`${rel}:${lineOf(node.getStart())} -> <${tagName} ${node.name.getText(sf)}="${text}">`);
            } else {
              const key = text.replace(/\s+/gu, " ");
              if (jaT(text) === text && !Object.hasOwn(ja, key)) {
                missingJa.push(`${rel}:${lineOf(node.getStart())} -> ${text}`);
              }
              if (enT(text) === text && !Object.hasOwn(en, key)) {
                missingEn.push(`${rel}:${lineOf(node.getStart())} -> ${text}`);
              }
            }
          }
        }

        ts.forEachChild(node, visit);
      };

      visit(sf);
    }

    expect(missingJa, "Missing Japanese translations for t(...) calls").toEqual([]);
    expect(missingEn, "Missing English translations for t(...) calls").toEqual([]);
    expect(unwrappedJsx, "Unwrapped Vietnamese JSX text (missing t(...))").toEqual([]);
  });
});
