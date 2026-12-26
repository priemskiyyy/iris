const names = new Map([
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["apos", "'"],
]);

/** The text behind `&#x26;`, `&#38;` and `&amp;`. In one go, because what comes out is text and not a code again. */
export const decodeXml = (text: string) =>
  text.replaceAll(
    /&(?:#x([\da-f]+)|#(\d+)|([a-z]+));/gi,
    (whole, hex?: string, decimal?: string, name?: string) => {
      if (hex !== undefined) {
        return String.fromCodePoint(parseInt(hex, 16));
      }

      if (decimal !== undefined) {
        return String.fromCodePoint(parseInt(decimal, 10));
      }

      return names.get(name ?? "") ?? whole;
    },
  );
