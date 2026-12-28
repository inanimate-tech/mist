import { describe, expect, it } from "vitest";
import { Schema } from "@tiptap/pm/model";
import { parseClipboardText } from "~/lib/clipboard";

const schema = new Schema({
  nodes: {
    doc: { content: "paragraph+" },
    paragraph: { content: "text*" },
    text: { inline: true },
  },
});

describe("plain text paste", () => {
  it.each(["\n", "\r\n", "\r"])("preserves empty lines with %j", (newline) => {
    const doc = schema.node("doc", null, [schema.node("paragraph")]);
    const lines = ["", "one", "", "", "  two", ""];
    const slice = parseClipboardText(lines.join(newline), doc.resolve(1));
    const result = doc.replace(1, 1, slice);
    expect(result.children.map((node) => node.textContent)).toEqual(lines);
  });
});
