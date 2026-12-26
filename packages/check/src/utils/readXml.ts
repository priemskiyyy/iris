import { readFile } from "node:fs/promises";
import type { XmlElement } from "src/types/XmlElement";
import { decodeXml } from "src/utils/decodeXml";

const SKIPPED = /<!--[\s\S]*?-->|<[?!](?!\[CDATA\[)[^>]*>/;
const CDATA = /<!\[CDATA\[(?<raw>[\s\S]*?)\]\]>/;
const END = /<\/(?<closed>[^\s>]+)\s*>/;

const START =
  /<(?<opened>[^\s/>!?]+)(?<rest>(?:[\s/](?:[^>"']|"[^"]*"|'[^']*')*)?)>/;

const TEXT = /(?<text>[^<]+)/;

const TOKEN = new RegExp(
  [SKIPPED, CDATA, END, START, TEXT].map(({ source }) => source).join("|"),
  "g",
);

const ATTRIBUTE = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

const createElement = (name: string, rest: string): XmlElement => ({
  name,
  attributes: new Map(
    Array.from(
      rest.matchAll(ATTRIBUTE),
      ([, key = "", double, single = ""]) => [key, decodeXml(double ?? single)],
    ),
  ),
  text: "",
  children: [],
});

/** The outermost tag of an XML file, or nothing when there is none. It throws rather than read a broken file by halves. */
export const readXml = async (file: string) => {
  const xml = await readFile(file, "utf8");
  const top = createElement("", "");
  let parents: XmlElement[] = [];
  let current = top;

  for (const { groups = {} } of xml.matchAll(TOKEN)) {
    const { raw = "", closed, opened, rest = "", text = "" } = groups;

    current.text += raw + decodeXml(text);

    if (opened !== undefined) {
      const element = createElement(opened, rest);

      current.children.push(element);

      if (!rest.endsWith("/")) {
        parents = [...parents, current];
        current = element;
      }
    }

    if (closed === undefined) {
      continue;
    }

    if (closed !== current.name) {
      throw new Error(
        `${file} cannot be read: </${closed}> closes <${current.name}>.`,
      );
    }

    current = parents.at(-1) ?? top;
    parents = parents.slice(0, -1);
  }

  if (current !== top) {
    throw new Error(
      `${file} cannot be read: <${current.name}> is never closed.`,
    );
  }

  return top.children.at(0);
};
