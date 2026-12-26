import { readXml } from "src/utils/readXml";

/** Every text of an `Info.plist`, by its key. A key deeper in the file belongs to something else. */
export const readInfoPlist = async (file: string) => {
  const plist = await readXml(file);

  if (plist?.name !== "plist") {
    throw new Error(
      `${file} is not an XML property list. Convert it with: plutil -convert xml1`,
    );
  }

  const entries = plist.children.at(0)?.children ?? [];
  const texts = new Map<string, string>();

  for (const [index, { name, text }] of entries.entries()) {
    const value = entries.at(index + 1);

    if (name === "key" && value?.name === "string") {
      texts.set(text.trim(), value.text);
    }
  }

  return texts;
};
