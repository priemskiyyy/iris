/** What happened on the page, for the tests to read. */
export const seen = {
  mismatches: new Array<string>(),
  tracks: new Array<MediaStreamTrack>(),
  /** How often the camera or the microphone was opened. */
  opened: 0,
  /** How often the place was asked for. */
  located: 0,
  renders: { selected: 0, equal: 0 },
};
