import { decodeXml } from "src/utils/decodeXml";
import { expect, test } from "vitest";

test.each([
  ["Scan &amp; go", "Scan & go"],
  ["&lt;b&gt; &quot;now&quot; &apos;", '<b> "now" \''],
  ["&#38; &#x26; &#X1F600;", "& & \u{1F600}"],
  ["&#38;amp;", "&amp;"],
  ["Tom & Jerry, &nobody;", "Tom & Jerry, &nobody;"],
])("%s is %s", (xml, text) => {
  expect(decodeXml(xml)).toBe(text);
});
