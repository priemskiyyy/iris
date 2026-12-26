import { readFile } from "node:fs/promises";

const COMMENT = /^=begin\b[\s\S]+?^=end\b|#.*$/gm;

/** The list in brackets, or in the short form of Ruby: `%w[Camera Microphone]`. */
const CALL =
  /setup_permissions[\s(]*(?:\[(?<quoted>[^\]]*)\]|%w[[(](?<words>[^\])]*)[\])])/g;

const NAME = /["']([^"']+)["']/g;

const readQuoted = (list: string) =>
  Array.from(list.matchAll(NAME), ([, name = ""]) => name);

/** The names in `setup_permissions` of a `Podfile`, or in the JSON file that Swift Package Manager has instead. */
export const readPodNames = async (file: string) => {
  const text = await readFile(file, "utf8");

  if (file.endsWith(".json")) {
    return readQuoted(text);
  }

  const calls = Array.from(text.replace(COMMENT, "").matchAll(CALL));
  // Every call writes the list of the SDK anew.
  const { quoted = "", words = "" } = calls.at(-1)?.groups ?? {};

  return [...readQuoted(quoted), ...words.split(/\s+/)];
};
