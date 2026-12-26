/** One tag of an XML file, with everything between it and its end. */
export type XmlElement = {
  name: string;
  attributes: Map<string, string>;
  /** Only what stands in the tag itself, not in its children. */
  text: string;
  children: XmlElement[];
};
