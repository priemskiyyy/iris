// Mistakes that somebody could make in this code. The tests have to notice each of them. See mutate.mjs.

const CORE = "packages/core/src";
const IRIS = `${CORE}/utils/Iris.ts`;
const TRACKED = `${CORE}/utils/internal/TrackedPermission.ts`;
const GROUP = `${CORE}/utils/internal/TrackedGroup.ts`;
const GROUP_STATE = `${CORE}/utils/internal/createGroupState.ts`;
const SUBSCRIBE = `${CORE}/utils/internal/subscribeToAll.ts`;
const GUESS = `${CORE}/utils/internal/isGuess.ts`;
const DEPENDENT = `${CORE}/utils/internal/DependentPermission.ts`;
const CUSTOM = `${CORE}/utils/custom.ts`;
const STORE = `${CORE}/utils/common/Store.ts`;
const MOCK = `${CORE}/mock/createMockAdapter.ts`;
const BEHAVIORS = `${CORE}/mock/internal/behaviors.ts`;
const MOCK_TOGETHER = `${CORE}/mock/internal/askTogether.ts`;
const MOCK_PROMPTS = `${CORE}/mock/internal/MockPrompts.ts`;
const KIT = `${CORE}/testing/adapterLaws.ts`;
const NAMES = `${CORE}/utils/constants/nativeNames.ts`;
const REACT = "packages/react/src";
const SELECTION = `${REACT}/utils/createSelection.ts`;
const USE_SELECTION = `${REACT}/hooks/internal/useSelection.ts`;
const BROWSER = "packages/adapters/browser/src";
const BROWSER_ADAPTER = `${BROWSER}/browser.ts`;
const MEDIA = `${BROWSER}/utils/Media.ts`;
const ADMISSIONS = `${BROWSER}/utils/Admissions.ts`;
const OPEN_MEDIA = `${BROWSER}/utils/openMedia.ts`;
const LOCATION = `${BROWSER}/utils/askLocation.ts`;
const FORBIDDEN = `${BROWSER}/utils/isForbidden.ts`;
const EXPO = "packages/adapters/expo/src";
const EXPO_ACCURACY = `${EXPO}/utils/createAccuracyChange.ts`;
const EXPO_SOURCES = `${EXPO}/utils/createSources.ts`;
const DOUBT = `${EXPO}/utils/doubtBlocks.ts`;
const IS_NEW = `${EXPO}/utils/isNew.ts`;
const IS_ANDROID = `${EXPO}/utils/isAndroidPhone.ts`;
const PLUGIN = `${EXPO}/utils/withIris.ts`;
const FOR_EVERY_PHONE = `${EXPO}/utils/nameForEveryPhone.ts`;
const FOR_MEDIA = `${EXPO}/utils/askForMedia.ts`;
const IN_FRONT = `${EXPO}/utils/askInFront.ts`;
const UNTIL_ACTIVE = `${EXPO}/utils/waitUntilActive.ts`;
const ON_ANDROID = `${EXPO}/utils/askOnAndroid.ts`;
const EXPO_PATIENT = `${EXPO}/utils/waitForAnswer.ts`;
const EXPO_TURN = `${EXPO}/utils/waitForTurn.ts`;
const NATIVE = "packages/adapters/react-native-permissions/src";
const ACCURACY = `${NATIVE}/utils/createAccuracyChange.ts`;
const ANDROID = `${NATIVE}/utils/createAndroidSources.ts`;
const IOS = `${NATIVE}/utils/createIosSources.ts`;
const EXACT = `${NATIVE}/utils/isExact.ts`;
const ANDROID_READER = `${NATIVE}/utils/createAndroidReader.ts`;
const PATIENT = `${NATIVE}/utils/waitForAnswer.ts`;
const TURN = `${NATIVE}/utils/waitForTurn.ts`;
const VERSIONS = `${NATIVE}/utils/getAndroidRequirements.ts`;
const JOIN = `${NATIVE}/utils/joinStatuses.ts`;
const CHECK = "packages/check/src";
const CHECK_ALL = `${CHECK}/checkNativeConfig.ts`;
const CHECK_IOS = `${CHECK}/utils/checkInfoPlist.ts`;
const CHECK_ANDROID = `${CHECK}/utils/checkManifest.ts`;
const READ_IOS = `${CHECK}/utils/readInfoPlist.ts`;
const READ_XML = `${CHECK}/utils/readXml.ts`;
const READ_ANDROID = `${CHECK}/utils/readManifest.ts`;
const CHECK_PODS = `${CHECK}/utils/checkPodfile.ts`;
const READ_PODS = `${CHECK}/utils/readPodNames.ts`;
const CHECK_PLAY = `${CHECK}/utils/checkGooglePlay.ts`;
const DECODE = `${CHECK}/utils/decodeXml.ts`;
const DEVTOOLS = "packages/devtools/src";
const SIMULATOR = `${DEVTOOLS}/utils/createSimulator.ts`;
const SIMULATED = `${DEVTOOLS}/utils/internal/SimulatedSource.ts`;
const EXPLAIN = `${DEVTOOLS}/utils/explain.ts`;
const IN_STATE = `${DEVTOOLS}/utils/internal/createIrisIn.ts`;
const STATUSES = `${DEVTOOLS}/utils/internal/listStatuses.ts`;
const ROW = `${DEVTOOLS}/components/internal/PermissionRow.tsx`;
const WATCH_BROWSER = `${BROWSER}/utils/watchBrowser.ts`;

export const mutants = [
  {
    file: IRIS,
    describes: "nothing works at all",
    find: "    this.#adapter = adapter;\n",
    replace: "",
  },
  {
    file: IRIS,
    describes: "a kind without a source is found out on a screen",
    find: "if (source === undefined) {",
    replace: "if (false) {",
  },
  {
    file: IRIS,
    describes: "background location is declared without location",
    find: "if (this.#tracked.has(kind) && !this.#tracked.has(need)) {",
    replace: "if (false) {",
  },
  {
    file: IRIS,
    describes: "a second start reads and watches again",
    find: 'if (this.#status.get().state === "idle") {',
    replace: "if (true) {",
  },
  {
    file: IRIS,
    describes: "dispose goes on listening to the platform",
    find: "    this.#stop();\n",
    replace: "",
  },
  {
    file: IRIS,
    describes: "a platform that does not stop still wakes a disposed Iris",
    find: "      if (this.#isDisposed) {\n        return;",
    replace: "      if (false) {\n        return;",
  },
  {
    file: IRIS,
    describes: "a disposed Iris becomes ready",
    find: 'if (this.#status.get().state === "loading") {',
    replace: "if (true) {",
  },
  {
    file: IRIS,
    describes: "a group is made again on every call",
    find: "this.#groups.get(key) ?? this.#createGroup(kinds)",
    replace: "this.#createGroup(kinds)",
  },
  {
    file: IRIS,
    describes: "a kind that is named twice counts twice",
    find: "const kinds = [...new Set(named)];",
    replace: "const kinds = named;",
  },
  {
    file: IRIS,
    describes: "ensure does not look at what a permission needs",
    find: "[...new Set([...needed, ...kinds])]",
    replace: "[...new Set(kinds)]",
  },
  {
    file: IRIS,
    describes: "ensure asks without looking first",
    find: "permissions.map(({ look }) => look())",
    replace: "permissions.map(() => true)",
  },
  {
    file: IRIS,
    describes: "ensure asks again right after a no",
    find: "if (isAnswered && countRefusals(permissions) === refusals) {",
    replace: "if (isAnswered) {",
  },
  {
    file: IRIS,
    describes: "ensure never asks",
    find: "        await this.#askFor(kinds);\n      }\n",
    replace: "      }\n",
  },
  {
    file: IRIS,
    describes: "ensure answers while a prompt is open",
    find: "    while (listOpenPrompts(permissions).length > 0) {\n      await Promise.all(listOpenPrompts(permissions));\n    }\n",
    replace: "",
  },
  {
    file: IRIS,
    describes: "background location is asked for before location",
    find: "if (need === undefined || !permission.canTry) {",
    replace: "if (true) {",
  },
  {
    file: IRIS,
    describes: "a no to location is followed by a prompt for the background",
    find: "if (!isUsable(get()) && !isUsable(await this.#ask(need))) {",
    replace: "if (!isUsable(get()) && !(await this.#ask(need))) {",
  },
  {
    file: IRIS,
    describes: "a group goes on asking after a no",
    find: "!answers.every(isUsable) || countRefusals(permissions) !== refusals",
    replace: "false",
  },
  {
    file: IRIS,
    describes: "a group goes on although one of it is blocked meanwhile",
    find: "!answers.every(isUsable) || countRefusals(permissions) !== refusals",
    replace: "countRefusals(permissions) !== refusals",
  },
  {
    file: IRIS,
    describes: "a group asks for what somebody refused elsewhere",
    find: "!answers.every(isUsable) || countRefusals(permissions) !== refusals",
    replace: "!answers.every(isUsable)",
  },
  {
    file: IRIS,
    describes: "a group asks although one of it is blocked",
    find: "if (!missing.every((kind) => this.#canTry(kind))) {",
    replace: "if (false) {",
  },
  {
    file: IRIS,
    describes: "one prompt for several is never used",
    find: "if (askable.length < 2) {",
    replace: "if (askable.length < 9) {",
  },
  {
    file: IRIS,
    describes: "one prompt for several is used for one",
    find: "if (askable.length < 2) {",
    replace: "if (askable.length < 1) {",
  },
  {
    file: IRIS,
    describes: "a prompt for others stands in for the one that is due",
    find: "if (shared === undefined || !covered.includes(kind)) {",
    replace: "if (shared === undefined) {",
  },
  {
    file: IRIS,
    describes: "a prompt for several does not wait for its turn",
    find: "this.#queue.add(() => shared.ask())",
    replace: "shared.ask()",
  },
  {
    file: IRIS,
    describes: "an adapter that forgets an answer is not told",
    find: "if (answer === undefined) {",
    replace: "if (false) {",
  },
  {
    file: IRIS,
    describes: "the history grows for ever",
    find: "events.slice(-HISTORY_LENGTH)",
    replace: "events",
  },
  {
    file: IRIS,
    describes: "a block that is kept on every return pushes out the history",
    find: "!isRepeated || other !== last",
    replace: "other !== undefined",
  },
  {
    file: IRIS,
    describes: "an event with another reason takes the place of the last one",
    find: "last?.status === event.status && last.because === event.because",
    replace: "last?.status === event.status",
  },
  {
    file: IRIS,
    describes: "an event takes the place of one that says another status",
    find: "last?.status === event.status && last.because === event.because",
    replace: "last?.because === event.because",
  },
  {
    file: IRIS,
    describes: "an event takes the place of one of another permission",
    find: "history.filter(({ kind }) => kind === event.kind).at(-1)",
    replace: "history.at(-1)",
  },
  {
    file: TRACKED,
    describes: "a read during a prompt overwrites it",
    find: "    if (this.#prompt !== null) {\n      return;\n    }\n",
    replace: "",
  },
  {
    file: TRACKED,
    describes: "a slow read overwrites a newer answer",
    find: "    if (turn !== this.#turn) {\n      return true;\n    }\n\n    if (reading === null) {\n",
    replace: "    if (reading === null) {\n",
  },
  {
    file: TRACKED,
    describes: "a guess ends a proven block",
    find: "if (isGuess && isBlocked && !isReported) {",
    replace: "if (false) {",
  },
  {
    file: TRACKED,
    describes: "a change that the platform reports does not end a block",
    find: "      this.#isReportedAsChanged = true;\n",
    replace: "",
  },
  {
    file: TRACKED,
    describes: "the history does not say that a guess was thrown away",
    find: '      this.#options.record({\n        status: "blocked",\n        because: "kept: the platform did not look",\n      });\n',
    replace: "",
  },
  {
    file: TRACKED,
    describes: "ensure looks although it can ask, far from the tap",
    find: 'if (this.#prompt !== null || this.get().status === "askable") {',
    replace: "if (this.#prompt !== null) {",
  },
  {
    file: TRACKED,
    describes: "ensure looks while a prompt is open",
    find: 'if (this.#prompt !== null || this.get().status === "askable") {',
    replace: 'if (this.get().status === "askable") {',
  },
  {
    file: TRACKED,
    describes: "every caller of ensure looks for itself",
    find: "if (this.#look === null) {",
    replace: "if (true) {",
  },
  {
    file: TRACKED,
    describes: "a read that was overtaken is taken for an answer",
    find: "if (newest !== this.#newest) {",
    replace: "if (false) {",
  },
  {
    file: TRACKED,
    describes: "a slow read is heard although a prompt opened meanwhile",
    find: "    if (turn !== this.#turn) {\n      return true;\n",
    replace:
      "    if (turn !== this.#turn && this.#prompt === null) {\n      return true;\n",
  },
  {
    file: TRACKED,
    describes: "a prompt that breaks hides what somebody answered before",
    find: '      await this.read("read");\n\n      throw error;',
    replace: "      throw error;",
  },
  {
    file: TRACKED,
    describes: "a double tap opens two prompts",
    find: "    if (this.#prompt !== null) {\n      return this.#prompt;\n    }\n\n    const state = this.get();\n\n    if (!this.canTry) {",
    replace:
      "    const state = this.get();\n\n    if (!this.canTry && this.#prompt === null) {",
  },
  {
    file: TRACKED,
    describes: "an old button opens a prompt",
    find: 'if (state.status !== "limited") {',
    replace: "if (false) {",
  },
  {
    file: TRACKED,
    describes: "a no is not counted",
    find: "        this.#refusals += 1;\n",
    replace: "",
  },
  {
    file: TRACKED,
    describes: "a yes is counted as a no",
    find: "if (!isUsable(state)) {",
    replace: "if (true) {",
  },
  {
    file: TRACKED,
    describes: "a prompt that broke says asking for ever",
    find: '      this.#set(before, "prompt failed");\n',
    replace: "",
  },
  {
    file: TRACKED,
    describes: "a prompt that broke is swallowed",
    find: "      throw error;\n",
    replace: "      return before;\n",
  },
  {
    file: TRACKED,
    describes: "a read that began before the prompt answers after it",
    find: "    this.#takeTurn();\n    this.#prompt = prompt;",
    replace: "    this.#prompt = prompt;",
  },
  {
    file: TRACKED,
    describes: "prompts do not wait for each other",
    find: "this.askTogether(() => queue.add(() => source.ask()))",
    replace: "this.askTogether(() => source.ask())",
  },
  {
    file: TRACKED,
    describes: "a picker does not wait for a prompt",
    find: "queue.add(() => source.change?.() ?? source.read())",
    replace: "(source.change?.() ?? source.read())",
  },
  {
    file: TRACKED,
    describes: "a module that throws breaks a read",
    find: "      this.#readError = error;\n\n      return null;",
    replace: "      throw error;",
  },
  {
    file: TRACKED,
    describes: "the same answer renders again",
    find: "    if (state.status === this.get().status) {\n",
    replace: "    if (false) {\n",
  },
  {
    file: TRACKED,
    describes: "a listener that acts at once turns the history around",
    find: "    this.#options.record({ status: state.status, because });\n    tell();",
    replace:
      "    tell();\n    this.#options.record({ status: state.status, because });",
  },
  {
    file: GROUP,
    describes: "a group is a new object on every read",
    find: "if (!isSame(group, this.#state)) {",
    replace: "if (true) {",
  },
  {
    file: GROUP,
    describes: "a group keeps an old list of what is missing",
    find: "  one.status === other.status &&\n  listKinds(one).join() === listKinds(other).join();",
    replace: "  one.status === other.status;",
  },
  {
    file: SUBSCRIBE,
    describes: "a group tells everybody although nothing changed",
    find: "      if (next === last) {\n        return;\n      }\n",
    replace: "",
  },
  {
    file: SUBSCRIBE,
    describes: "a group cannot be left",
    find: "      stop();\n",
    replace: "",
  },
  {
    file: GROUP_STATE,
    describes: "a group offers a button although one of it is blocked",
    find: "  blocked: 1,",
    replace: "  blocked: 5,",
  },
  {
    file: GROUP_STATE,
    describes: "a group offers a button while a prompt is open",
    find: "  asking: 2,",
    replace: "  asking: 5,",
  },
  {
    file: GROUP_STATE,
    describes: "a group offers a button before everything was read",
    find: "  unknown: 3,",
    replace: "  unknown: 5,",
  },
  {
    file: GROUP_STATE,
    describes: "a group names only the first that is missing",
    find: "    return [member.kind];",
    replace: "    return [];",
  },
  {
    file: `${CORE}/utils/internal/PromptQueue.ts`,
    describes: "a platform with its own queue waits twice",
    find: 'if (this.#owner !== "platform") {',
    replace: "if (true) {",
  },
  {
    file: `${CORE}/utils/internal/PromptQueue.ts`,
    describes: "a prompt that broke blocks all others for ever",
    find: "this.#last = Promise.allSettled([shown]);",
    replace: "this.#last = shown;",
  },
  {
    file: `${CORE}/utils/internal/isUsable.ts`,
    describes: "a part of the photos counts as a no",
    find: 'status === "granted" || status === "limited"',
    replace: 'status === "granted"',
  },
  {
    file: `${CORE}/utils/custom.ts`,
    describes: "a source that was replaced is still asked for with the others",
    find: "wanted.filter((kind) => !Object.keys(extra).includes(kind))",
    replace: "wanted",
  },
  {
    file: `${CORE}/utils/custom.ts`,
    describes: "a source of the app does not win",
    find: "{ ...adapter.sources, ...extra }",
    replace: "{ ...extra, ...adapter.sources }",
  },
  {
    file: `${CORE}/utils/permission.ts`,
    describes: "an empty reason is all right",
    find: 'if (reason.trim() === "") {',
    replace: "if (false) {",
  },
  {
    file: `${CORE}/utils/getNativeConfig.ts`,
    describes: "a manifest gets the short name",
    find: "`android.permission.${name}`",
    replace: "name",
  },
  {
    file: `${CORE}/utils/constants/needs.ts`,
    describes: "background location needs nothing",
    find: "backgroundLocation",
    replace: "somethingElse",
  },
  {
    file: STORE,
    describes: "a listener hears of a value that is old already",
    find: "      if (this.#value !== value) {\n        return;\n      }\n",
    replace: "",
  },
  {
    file: STORE,
    describes: "a listener that has left is still told",
    find: "      if (!this.#listeners.has(listener)) {\n        continue;\n      }\n",
    replace: "",
  },
  {
    file: STORE,
    describes: "a listener that throws keeps the others from hearing",
    find: "        reportError(error);\n",
    replace: "        throw error;\n",
  },
  {
    file: STORE,
    describes: "the same function twice is one listener",
    find: "const listener = () => notify();",
    replace: "const listener = notify;",
  },
  {
    file: IRIS,
    describes: "an Iris that was disposed while it started still reads",
    find: "    if (this.#isDisposed) {\n      return;\n    }\n\n    await",
    replace: "    await",
  },
  {
    file: IRIS,
    describes: "a disposed Iris hears a late answer",
    find: "      permission.forgetReads();\n",
    replace: "",
  },
  {
    file: IRIS,
    describes:
      "ensure answers with a yes from before when the platform is silent",
    find: "const isKnown = isAnswered || isOutOfReach(state);",
    replace: "const isKnown = true;",
  },
  {
    file: IRIS,
    describes: "ensure forgets a no when the platform is silent",
    find: "const isKnown = isAnswered || isOutOfReach(state);",
    replace: "const isKnown = isAnswered;",
  },
  {
    file: IRIS,
    describes: "ensure asks for the rest when the platform is silent about one",
    find: "if (isAnswered && countRefusals(permissions) === refusals) {",
    replace: "if (countRefusals(permissions) === refusals) {",
  },
  {
    file: IRIS,
    describes: "ensure looks one tick after the last prompt closed",
    find: "    const state = await this.#doAtRest(kinds, get);\n",
    replace:
      "    await this.#doAtRest(kinds, get);\n\n    const state = get();\n",
  },
  {
    file: IRIS,
    describes: "an old button tries a block that is only in doubt",
    find: '    if (state.status !== "askable") {\n      return Promise.resolve(state);\n    }\n\n    return this.#ask(kind);',
    replace: "    return this.#ask(kind);",
  },
  {
    file: IRIS,
    describes: "a group asks although what one of it needs is blocked",
    find: "return need === undefined || this.#isUsable(need) || this.#canTry(need);",
    replace: "return true;",
  },
  {
    file: TRACKED,
    describes: "ensure believes a block that the platform may only hide",
    find: 'this.get().status === "blocked" && this.#isBlockInDoubt',
    replace: "false",
  },
  {
    file: TRACKED,
    describes: "ensure tries a block that the platform is sure of",
    find: 'this.get().status === "blocked" && this.#isBlockInDoubt',
    replace: 'this.get().status === "blocked"',
  },
  {
    file: TRACKED,
    describes: "a change from before the prompt ends the block that came of it",
    find: "      this.#isReportedAsChanged = false;\n      this.#isBlockInDoubt = false;\n",
    replace: "      this.#isBlockInDoubt = false;\n",
  },
  {
    file: TRACKED,
    describes: "a change that was heard already ends a later block",
    find: "    this.#isReportedAsChanged = false;\n    this.#isBlockInDoubt = isGuess;\n",
    replace: "    this.#isBlockInDoubt = isGuess;\n",
  },
  {
    file: TRACKED,
    describes: "nobody learns that the platform was silent",
    find: "      return false;\n",
    replace: "      return true;\n",
  },
  {
    file: GROUP,
    describes: "the second tap on a group does not hear the answer",
    find: "if (this.#asking !== null) {",
    replace: "if (false) {",
  },
  {
    file: GROUP,
    describes: "a group can be asked only once",
    find: "      this.#asking = null;\n",
    replace: "",
  },
  {
    file: GROUP,
    describes: "an old group button asks although one of it is blocked",
    find: 'if (group.status !== "askable") {',
    replace: "if (false) {",
  },
  {
    file: IRIS,
    describes: "a group gives up when somebody asks for the location already",
    find: "if (!canTry && openPrompt === null) {",
    replace: "if (!canTry) {",
  },
  {
    file: DEPENDENT,
    describes: "the background offers a button that cannot help",
    find: 'if (state.status === "askable" && isOutOfReach(need)) {',
    replace: "if (false) {",
  },
  {
    file: DEPENDENT,
    describes: "nobody hears that the location is allowed again",
    find: "[permission, need]",
    replace: "[permission]",
  },
  {
    file: CUSTOM,
    describes: "custom forgets that the platform has a queue",
    find: "    queue,\n",
    replace: "",
  },
  {
    file: SELECTION,
    describes: "a selector runs again on every read, and React never stops",
    find: "if (last !== null && Object.is(last.state, state)) {",
    replace: "if (false) {",
  },
  {
    file: SELECTION,
    describes: "an equal selection renders again",
    find: "if (previous !== null && isEqual(previous.selected, selected)) {",
    replace: "if (false) {",
  },
  {
    file: SELECTION,
    describes: "a selector in the component forgets what was shown",
    find: "const previous = getPrevious();",
    replace: "const previous = last;",
  },
  {
    file: `${REACT}/hooks/internal/useSelection.ts`,
    describes: "a new selector is ignored",
    find: "[source, selector, isEqual]",
    replace: "[source]",
  },
  {
    file: `${REACT}/hooks/internal/useSelection.ts`,
    describes: "a page from the server says what the device says",
    find: "() => select(server)",
    replace: "() => select(source.get())",
  },
  {
    file: `${REACT}/hooks/internal/useSelection.ts`,
    describes: "a screen hears nothing",
    find: "    source.subscribe,\n",
    replace: "    () => () => {},\n",
  },
  {
    file: `${REACT}/hooks/usePermissions.ts`,
    describes: "a page from the server says what the group says",
    find: "useSyncExternalStore(subscribe, get, getServerState)",
    replace: "useSyncExternalStore(subscribe, get, get)",
  },
  {
    file: `${REACT}/hooks/useIrisStatus.ts`,
    describes: "a page from the server says that Iris is ready",
    find: "status.get, getServerStatus",
    replace: "status.get, status.get",
  },
  {
    file: `${REACT}/utils/getProvided.ts`,
    describes: "a screen outside the provider breaks without a word",
    find: "if (provided === null) {",
    replace: "if (false) {",
  },
  {
    file: `${BROWSER}/browser.ts`,
    describes: "a server says that a browser can be asked",
    find: "document === undefined",
    replace: "document === null",
  },
  {
    file: `${BROWSER}/browser.ts`,
    describes: "a browser waits for one prompt before it shows the next",
    find: '    queue: "platform",\n',
    replace: "",
  },
  {
    file: `${BROWSER}/browser.ts`,
    describes: "the camera and the microphone are two prompts",
    find: "if (!MEDIA.every((kind) => wanted.includes(kind))) {",
    replace: "if (wanted.length > 0) {",
  },
  {
    file: `${BROWSER}/browser.ts`,
    describes: "the camera alone asks for the microphone too",
    find: "MEDIA.every(",
    replace: "MEDIA.some(",
  },
  {
    file: `${BROWSER}/browser.ts`,
    describes: "a page without geolocation offers to ask for it",
    find: '    if (navigator.geolocation === undefined) {\n      return { status: "unavailable" };\n    }\n\n',
    replace: "",
  },
  {
    file: `${BROWSER}/browser.ts`,
    describes: "a block in a browser leads to settings that nobody can open",
    find: 'settings: { kind: "explain" }',
    replace: 'settings: { kind: "open", open: async () => {} }',
  },
  {
    file: "packages/adapters/browser/src/utils/findStatus.ts",
    describes: "a browser that knows no permission breaks the read",
    find: "return undefined;",
    replace: 'throw new TypeError("camera");',
  },
  {
    file: `${BROWSER}/utils/queryPermission.ts`,
    describes: "a block in a browser reads as askable",
    find: 'denied: { status: "blocked" }',
    replace: 'denied: { status: "askable", proof: "none" }',
  },
  {
    file: `${BROWSER}/utils/queryPermission.ts`,
    describes: "a guess in a browser counts as proof",
    find: 'proof: "none"',
    replace: 'proof: "platform"',
  },
  {
    file: `${BROWSER}/utils/explainRefusal.ts`,
    describes: "a no from the system behind the browser reads as granted",
    find: '  if (answer.status === "granted") {\n    return { status: "blocked" };\n  }\n\n',
    replace: "",
  },
  {
    file: OPEN_MEDIA,
    describes: "the camera light stays on",
    find: "      track.stop();\n",
    replace: "",
  },
  {
    file: OPEN_MEDIA,
    describes: "a camera that another app uses breaks the prompt",
    find: '  ["NotReadableError", "allowed"],\n',
    replace: "",
  },
  {
    file: OPEN_MEDIA,
    describes: "a camera that could not start breaks the prompt",
    find: '  ["AbortError", "allowed"],\n',
    replace: "",
  },
  {
    file: OPEN_MEDIA,
    describes: "an error that nobody knows is swallowed",
    find: "    if (outcome === undefined) {\n      throw error;\n    }",
    replace: '    if (outcome === undefined) {\n      return "refused";\n    }',
  },
  {
    file: OPEN_MEDIA,
    describes: "asking for the camera opens the microphone",
    find: 'audio: kinds.includes("microphone")',
    replace: "audio: true",
  },
  {
    file: MEDIA,
    describes: "a camera that is not there can be asked for",
    find: '    if (!(await this.#isThere(kind))) {\n      return { status: "unavailable" };\n    }\n\n',
    replace: "",
  },
  {
    file: MEDIA,
    describes: "what was not found is forgotten",
    find: "      this.#missing.add(kind);\n\n      return {",
    replace: "      return {",
  },
  {
    file: MEDIA,
    describes: "what was not found once is never found again",
    find: "    this.#missing.clear();\n",
    replace: "",
  },
  {
    file: MEDIA,
    describes: "a missing camera blames the microphone too",
    find: "      return this.#askOneByOne();",
    replace:
      '      return {\n        camera: { status: "unavailable" },\n        microphone: { status: "unavailable" },\n      };',
  },
  {
    file: MEDIA,
    describes: "the microphone is asked for although the call has no camera",
    find: 'microphone: await this.read("microphone")',
    replace: 'microphone: await this.ask("microphone")',
  },
  {
    file: MEDIA,
    describes: "a no to one of two blocks both",
    find: '    if (camera.status !== "granted" || microphone.status !== "granted") {\n      return { camera, microphone };\n    }\n\n',
    replace: "",
  },
  {
    file: MEDIA,
    describes: "a no from the system to both reads as granted",
    find: 'camera.status !== "granted" || microphone.status !== "granted"',
    replace: 'camera.status !== "asking"',
  },
  {
    file: MEDIA,
    describes: "a hidden page waits for its devices for ever",
    find: 'document?.visibilityState !== "visible" || ',
    replace: "",
  },
  {
    file: MEDIA,
    describes: "a page without focus waits for its devices for ever",
    find: " || !document.hasFocus?.()",
    replace: "",
  },
  {
    file: MEDIA,
    describes: "a browser that hides its devices has none",
    find: "    if (devices.length === 0) {\n      return !this.#missing.has(kind);\n    }\n\n",
    replace: "",
  },
  {
    file: MEDIA,
    describes:
      "a computer without a camera shows one because it has a microphone",
    find: "devices.some((device) => device.kind === DEVICES[kind])",
    replace: "devices.length > 0",
  },
  {
    file: LOCATION,
    describes: "Chrome gives up before the person can answer",
    find: "timeout: 10_000",
    replace: "timeout: 0",
  },
  {
    file: LOCATION,
    describes: "a new place is looked for, although any will do",
    find: "maximumAge: Infinity, ",
    replace: "",
  },
  {
    file: LOCATION,
    describes: "a no to the location reads as granted",
    find: '  if (code === REFUSED) {\n    return explainRefusal(navigator, "geolocation");\n  }\n\n',
    replace: "",
  },
  {
    file: LOCATION,
    describes: "a place that took too long counts as allowed",
    find: '  if (code === TIMED_OUT) {\n    return queryPermission(navigator, "geolocation");\n  }\n\n',
    replace: "",
  },
  {
    file: WATCH_BROWSER,
    describes: "leaving the page reads everything",
    find: 'if (document.visibilityState === "visible") {',
    replace: 'if (document.visibilityState !== "") {',
  },
  {
    file: WATCH_BROWSER,
    describes: "coming back to the page reads nothing",
    find: '  document.addEventListener("visibilitychange", showPage);\n',
    replace: "",
  },
  {
    file: WATCH_BROWSER,
    describes: "a change next to the address is not heard",
    find: '    status?.addEventListener("change", changePermission);\n',
    replace: "",
  },
  {
    file: WATCH_BROWSER,
    describes: "a new device lifts a block",
    find: '    plug();\n    look("returned");',
    replace: '    plug();\n    look("changed");',
  },
  {
    file: WATCH_BROWSER,
    describes: "a new device is not noticed",
    find: '  mediaDevices?.addEventListener?.("devicechange", changeDevices);\n',
    replace: "",
  },
  {
    file: WATCH_BROWSER,
    describes: "the page is watched after it was told to stop",
    find: '    document.removeEventListener("visibilitychange", showPage);\n',
    replace: "",
  },
  {
    file: WATCH_BROWSER,
    describes: "the devices are watched after they were told to stop",
    find: '    mediaDevices?.removeEventListener?.("devicechange", changeDevices);\n',
    replace: "",
  },
  {
    file: WATCH_BROWSER,
    describes: "the permissions are watched after they were told to stop",
    find: 'found?.removeEventListener("change", changePermission)',
    replace: "found",
  },
  {
    file: WATCH_BROWSER,
    describes: "a page that gets the focus does not look for its devices",
    find: '  host.addEventListener?.("focus", focusPage);\n',
    replace: "",
  },
  {
    file: WATCH_BROWSER,
    describes: "the focus is watched after it was told to stop",
    find: '    host.removeEventListener?.("focus", focusPage);\n',
    replace: "",
  },
  {
    file: MEDIA,
    describes: "a missing camera is offered to somebody who comes back",
    find: "      this.#missing.add(kind);\n\n      return false;",
    replace: "      return false;",
  },
  {
    file: MEDIA,
    describes: "a camera that was found again is missing without the focus",
    find: "    this.#missing.delete(kind);\n\n    return true;",
    replace: "    return true;",
  },
  {
    file: MEDIA,
    describes:
      "a yes to the camera is forgotten when the browser does not admit it",
    find: "return this.#admissions.confirm(kind);",
    replace: 'return { status: "granted" };',
  },
  {
    file: MEDIA,
    describes:
      "a yes to the camera of a call is forgotten when the browser does not admit it",
    find: 'this.#admissions.confirm("camera")',
    replace: '{ status: "granted" }',
  },
  {
    file: MEDIA,
    describes:
      "a yes to the microphone of a call is forgotten when the browser does not admit it",
    find: 'this.#admissions.confirm("microphone")',
    replace: '{ status: "granted" }',
  },
  {
    file: LOCATION,
    describes:
      "a yes to the location is forgotten when the browser does not admit it",
    find: 'return admissions.confirm("geolocation");',
    replace: 'return { status: "granted" };',
  },
  {
    file: ADMISSIONS,
    describes:
      "every yes in a browser lasts, also one that the browser takes back",
    find: '    if (status === "askable") {\n      this.#opened.add(name);\n    }',
    replace:
      '    if (status !== "asking") {\n      this.#opened.add(name);\n    }',
  },
  {
    file: ADMISSIONS,
    describes: "a yes that the browser admits late never ends",
    find: "      this.#opened.delete(name);\n\n",
    replace: "",
  },
  {
    file: SELECTION,
    describes: "the button for the photos asks for the camera",
    find: "if (shown.current?.source !== source) {",
    replace: "if (shown.current === null) {",
  },
  {
    file: USE_SELECTION,
    describes: "a selection remembers the kind before this one",
    find: "[source, selector, isEqual]",
    replace: "[selector, isEqual]",
  },
  {
    file: SELECTION,
    describes: "a page from the server forgets what it showed",
    find: "const previous = getPrevious();",
    replace: "const previous = shown.current;",
  },
  {
    file: VERSIONS,
    describes: "Android 10 is taken for Android 9",
    find: "const ANDROID_10 = 29",
    replace: "const ANDROID_10 = 30",
  },
  {
    file: VERSIONS,
    describes: "Android 12 is taken for Android 11",
    find: "const ANDROID_12 = 31",
    replace: "const ANDROID_12 = 32",
  },
  {
    file: VERSIONS,
    describes: "Android 12L is taken for Android 13",
    find: "const ANDROID_13 = 33",
    replace: "const ANDROID_13 = 32",
  },
  {
    file: VERSIONS,
    describes: "before Android 10 the background is not on the phone",
    find: "    backgroundLocation: LOCATION,",
    replace: '    backgroundLocation: { rule: "impossible" },',
  },
  {
    file: VERSIONS,
    describes: "before Android 10 photos are saved without asking",
    find: '    savePhotos: {\n      rule: "all",\n      names: ["android.permission.WRITE_EXTERNAL_STORAGE"],\n    },',
    replace: '    savePhotos: { rule: "nothing" },',
  },
  {
    file: VERSIONS,
    describes: "before Android 10 nobody can count steps",
    find: '    motion: { rule: "nothing" },',
    replace: '    motion: { rule: "impossible" },',
  },
  {
    file: JOIN,
    describes: "a kind that asks for nothing is not there",
    find: '  if (requirement.rule === "nothing") {\n    return "granted";',
    replace:
      '  if (requirement.rule === "nothing") {\n    return "unavailable";',
  },
  {
    file: JOIN,
    describes: "a kind that Android does not have is granted",
    find: '  if (requirement.rule === "impossible") {\n    return "unavailable";',
    replace:
      '  if (requirement.rule === "impossible") {\n    return "granted";',
  },
  {
    file: JOIN,
    describes: "a part reads as a no",
    find: '    if (whole !== "granted" && statuses[requirement.part] === "granted") {\n      return "limited";\n    }\n\n',
    replace: "",
  },
  {
    file: JOIN,
    describes: "the whole reads as a part",
    find: 'whole !== "granted" && ',
    replace: "",
  },
  {
    file: JOIN,
    describes: "one of two is enough",
    find: "WORST_FIRST.find(",
    replace: "WORST_FIRST.findLast(",
  },
  {
    file: JOIN,
    describes: "a block of one of two reads as askable",
    find: '  "blocked",\n  "denied",',
    replace: '  "denied",\n  "blocked",',
  },
  {
    file: `${NATIVE}/utils/createSource.ts`,
    describes: "before Android 10 a location in part is half a background",
    find: 'limited: { status: "granted" }',
    replace: 'limited: { status: "unavailable" }',
  },
  {
    file: `${NATIVE}/utils/createPartialSource.ts`,
    describes: "a part of the photos counts as all of them",
    find: 'limited: { status: "limited" }',
    replace: 'limited: { status: "granted" }',
  },
  {
    file: `${NATIVE}/utils/createPartialSource.ts`,
    describes: "choosing other photos opens nothing",
    find: "      await change();\n\n",
    replace: "",
  },
  {
    file: ANDROID,
    describes: "Android claims to know a block",
    find: 'createSource(createReader(requirement), "none")',
    replace: 'createSource(createReader(requirement), "platform")',
  },
  {
    file: ANDROID,
    describes: "Android claims to know a block of the photos",
    find: 'change: reader.ask }, "none")',
    replace: 'change: reader.ask }, "platform")',
  },
  {
    file: ANDROID,
    describes: "Android opens nothing to change a part",
    find: "change: reader.ask",
    replace: "change: reader.read",
  },
  {
    file: ACCURACY,
    describes: "the exact place opens Settings before a prompt",
    find: "let shouldOpenSettings = false;",
    replace: "let shouldOpenSettings = true;",
  },
  {
    file: ACCURACY,
    describes: "a kept approximate place leaves a dead button",
    find: 'shouldOpenSettings = (await ask()) === "limited";',
    replace: "await ask();",
  },
  {
    file: ANDROID,
    describes: "Android claims to know a block of the location",
    find: '      },\n      "none",',
    replace: '      },\n      "platform",',
  },
  {
    file: ANDROID,
    describes: "Android has reminders",
    find: 'reminders: createFrom({ rule: "impossible" })',
    replace: 'reminders: createFrom({ rule: "nothing" })',
  },
  {
    file: ANDROID,
    describes: "a calendar on Android can only be read",
    find: '      "android.permission.WRITE_CALENDAR",\n',
    replace: "",
  },
  {
    file: ANDROID,
    describes: "speech on Android asks for nothing",
    find: 'speech: create("android.permission.RECORD_AUDIO")',
    replace: 'speech: createFrom({ rule: "nothing" })',
  },
  {
    file: EXACT,
    describes: "an approximate location on an iPhone counts as exact",
    find: '(await sdk.checkLocationAccuracy()) === "full"',
    replace: '(await sdk.checkLocationAccuracy()) !== ""',
  },
  {
    file: IOS,
    describes: "a refused location is asked how accurate it is",
    find: 'status === "granted" &&',
    replace: 'status !== "limited" &&',
  },
  {
    file: IOS,
    describes: "the location says how accurate it is only when it is read",
    find: "addAccuracy(await location.ask())",
    replace: "location.ask()",
  },
  {
    file: IOS,
    describes: "the exact place on an iPhone opens nothing",
    find: "change: () => sdk.openSettings()",
    replace: "change: async () => {}",
  },
  {
    file: IOS,
    describes: "other contacts open the photos",
    find: "change: () => sdk.openContactPicker()",
    replace: "change: () => sdk.openPhotoPicker()",
  },
  {
    file: IOS,
    describes: "an iPhone is not sure about anything",
    find: 'createSource(createIosReader(name), "platform")',
    replace: 'createSource(createIosReader(name), "none")',
  },
  {
    file: IOS,
    describes: "Face ID takes the end of another prompt for a yes",
    find: "          await waitUntilActive(appState);\n\n",
    replace: "",
  },
  {
    file: IOS,
    describes: "one request blocks the location in the background for good",
    find: 'return { status: "blocked", proof: "none" };',
    replace: "return answer;",
  },
  {
    file: PATIENT,
    describes: "a prompt opens while one of somebody else is open",
    find: "  await waitForTurn(appState);\n\n",
    replace: "",
  },
  {
    file: ANDROID_READER,
    describes: "a yes to the prompt of somebody else counts",
    find: "const status = await read();",
    replace: 'const status = answer === "granted" ? answer : await read();',
  },
  {
    file: ANDROID_READER,
    describes: "a lost answer is taken for a no",
    find: 'answer === "blocked" || answer === "denied"',
    replace: 'answer !== "granted"',
  },
  {
    file: PATIENT,
    describes: "a lost answer is waited for as long as the app runs",
    find: 'if (state === "active") {',
    replace: 'if (state === "") {',
  },
  {
    file: PATIENT,
    describes: "an answer is given up while its prompt is still open",
    find: "      clearTimeout(timer);\n\n      if",
    replace: "      if",
  },
  {
    file: PATIENT,
    describes: "an answer that is on its way is given up",
    find: "const PATIENCE = 5000;",
    replace: "const PATIENCE = 1;",
  },
  {
    file: PATIENT,
    describes: "every prompt on Android leaves a timer behind",
    find: "      clearTimeout(timer);\n      subscription",
    replace: "      subscription",
  },
  {
    file: PATIENT,
    describes: "a busy phone that opens the prompt late gives no answer",
    find: "| undefined;",
    replace: "| undefined = setTimeout(giveUp, PATIENCE);",
  },
  {
    file: TURN,
    describes: "a prompt takes the answer to the one before it",
    find: "const PAUSE = 1000;",
    replace: "const PAUSE = 0;",
  },
  {
    file: TURN,
    describes: "a prompt opens between two of somebody else",
    find: "      clearTimeout(timer);\n\n",
    replace: "",
  },
  {
    file: TURN,
    describes: "waiting for a turn leaves a listener behind",
    find: "        subscription.remove();\n",
    replace: "",
  },
  {
    file: TURN,
    describes: "a prompt that covers the app is not waited for",
    find: 'currentState === "inactive" || currentState === "background"',
    replace: 'currentState === "inactive"',
  },
  {
    file: `${NATIVE}/utils/waitUntilActive.ts`,
    describes: "Face ID is asked for when somebody leaves the app",
    find: 'if (state === "active") {',
    replace: 'if (state !== "") {',
  },
  {
    file: PATIENT,
    describes: "every prompt on Android leaves a listener behind",
    find: "      subscription.remove();\n",
    replace: "",
  },
  {
    file: `${NATIVE}/utils/createSources.ts`,
    describes: "any other platform is taken for Android",
    find: 'platform.OS === "android"',
    replace: 'platform.OS !== "ios"',
  },
  {
    file: `${NATIVE}/utils/watchAppState.ts`,
    describes: "leaving the app is a reason to look",
    find: 'if (state === "active") {',
    replace: 'if (state !== "") {',
  },
  {
    file: `${NATIVE}/utils/watchAppState.ts`,
    describes: "the app is watched after it was told to stop",
    find: "return () => subscription.remove();",
    replace: "return () => {};",
  },
  {
    file: EXPO_SOURCES,
    describes: "a module that is missing gives a kind that breaks",
    find: "if (module !== undefined) {",
    replace: "if (module !== null) {",
  },
  {
    file: `${EXPO}/utils/askExpo.ts`,
    describes: "a kind that the phone does not have breaks the read",
    find: 'error.code === "ERR_UNAVAILABLE"',
    replace: 'error.code === "ERR_NEVER"',
  },
  {
    file: `${EXPO}/utils/askExpo.ts`,
    describes: "a mistake in the manifest reads as a phone without the kind",
    find: "    throw error;\n",
    replace: "    return null;\n",
  },
  {
    file: `${EXPO}/utils/getAnswer.ts`,
    describes: "Expo says that a block can be asked for",
    find: "  if (response.canAskAgain) {\n    return",
    replace: "  if (!response.granted) {\n    return",
  },
  {
    file: `${EXPO}/utils/getAnswer.ts`,
    describes: "Expo is never sure that it can ask",
    find: 'proof: "platform"',
    replace: 'proof: "none"',
  },
  {
    file: `${EXPO}/utils/isPart.ts`,
    describes: "chosen photos count as all of them",
    find: 'accessPrivileges === "limited" ||\n  ',
    replace: "",
  },
  {
    file: `${EXPO}/utils/isPart.ts`,
    describes: "an approximate location on Android counts as exact",
    find: 'android?.accuracy === "coarse" ||\n  ',
    replace: "",
  },
  {
    file: `${EXPO}/utils/isPart.ts`,
    describes: "an approximate location in Expo on an iPhone counts as exact",
    find: 'ios?.accuracy === "reduced"',
    replace: "false",
  },
  {
    file: `${EXPO}/utils/createPartialSource.ts`,
    describes: "a part of nothing is a part",
    find: "response?.granted === true && isPart(response)",
    replace:
      'response !== null && (isPart(response) || response.accessPrivileges === "none")',
  },
  {
    file: `${EXPO}/utils/createPartialSource.ts`,
    describes: "choosing other photos in Expo opens nothing",
    find: "      await choose();\n\n",
    replace: "",
  },
  {
    file: EXPO_ACCURACY,
    describes: "the exact place on an iPhone shows a prompt that never comes",
    find: "let shouldOpenSettings = !isAndroid;",
    replace: "let shouldOpenSettings = false;",
  },
  {
    file: EXPO_ACCURACY,
    describes: "the exact place on Android opens Settings before a prompt",
    find: "let shouldOpenSettings = !isAndroid;",
    replace: "let shouldOpenSettings = true;",
  },
  {
    file: EXPO_ACCURACY,
    describes: "a kept approximate place leaves a dead button with Expo",
    find: "shouldOpenSettings = isPart(await request());",
    replace: "await request();",
  },
  {
    file: EXPO_SOURCES,
    describes: "the background asks for the location",
    find: "askInFront(appState, () => module.requestBackgroundPermissionsAsync())",
    replace:
      "askInFront(appState, () => module.getBackgroundPermissionsAsync())",
  },
  {
    file: EXPO_SOURCES,
    describes: "reading the microphone asks for it",
    find: "get: () => module.getRecordingPermissionsAsync()",
    replace: "get: () => module.requestRecordingPermissionsAsync()",
  },
  {
    file: `${EXPO}/utils/watchAppState.ts`,
    describes: "leaving an Expo app is a reason to look",
    find: 'if (state === "active") {',
    replace: 'if (state !== "") {',
  },
  {
    file: `${EXPO}/utils/watchAppState.ts`,
    describes: "an Expo app is watched after it was told to stop",
    find: "return () => subscription.remove();",
    replace: "return () => {};",
  },
  {
    file: IN_FRONT,
    describes: "somebody is asked while the prompt before is still closing",
    find: "  await waitUntilActive(appState);\n\n",
    replace: "",
  },
  {
    file: EXPO_SOURCES,
    describes: "a group on an iPhone loses the prompt for tracking",
    find: "askInFront(appState, () => module.requestTrackingPermissionsAsync())",
    replace: "module.requestTrackingPermissionsAsync()",
  },
  {
    file: EXPO_SOURCES,
    describes: "Expo gives up the prompt for the background location",
    find: "askInFront(appState, () => module.requestBackgroundPermissionsAsync())",
    replace: "module.requestBackgroundPermissionsAsync()",
  },
  {
    file: ON_ANDROID,
    describes: "Expo waits for good for an answer that somebody else took",
    find: "waitForAnswer(appState, request)",
    replace: "request()",
  },
  {
    file: ON_ANDROID,
    describes: "a lost answer from Expo is taken for a no",
    find: "if (response.granted) {",
    replace: "if (response.granted || !response.granted) {",
  },
  {
    file: `${EXPO}/utils/createPartialSource.ts`,
    describes:
      "choosing other photos waits for good when somebody else took the answer",
    find: "waitForAnswer(appState, change)",
    replace: "change()",
  },
  {
    file: EXPO_PATIENT,
    describes: "a prompt that Expo never opens is waited for",
    find: "let timer = setTimeout(giveUp, PATIENCE);",
    replace: "let timer = setTimeout(() => {}, PATIENCE);",
  },
  {
    file: EXPO_PATIENT,
    describes: "Expo opens a prompt while one of somebody else is open",
    find: "  await waitForTurn(appState);\n\n",
    replace: "",
  },
  {
    file: EXPO_PATIENT,
    describes: "an answer from Expo that is on its way is given up",
    find: "const PATIENCE = 5000;",
    replace: "const PATIENCE = 1;",
  },
  {
    file: EXPO_PATIENT,
    describes: "Expo leaves a timer behind with every prompt",
    find: "      clearTimeout(timer);\n      subscription",
    replace: "      subscription",
  },
  {
    file: EXPO_TURN,
    describes: "Expo asks before Android is done with the prompt before",
    find: "const PAUSE = 1000;",
    replace: "const PAUSE = 0;",
  },
  {
    file: EXPO_TURN,
    describes: "Expo asks between two prompts of somebody else",
    find: "      clearTimeout(timer);\n\n",
    replace: "",
  },
  {
    file: EXPO_TURN,
    describes: "Expo leaves a listener behind when it waits for a turn",
    find: "        subscription.remove();\n",
    replace: "",
  },
  {
    file: EXPO_TURN,
    describes: "Expo does not wait for a prompt that covers the app",
    find: 'currentState === "inactive" || currentState === "background"',
    replace: 'currentState === "inactive"',
  },
  {
    file: EXPO_PATIENT,
    describes: "Expo leaves a listener behind with every prompt",
    find: "      subscription.remove();\n",
    replace: "",
  },
  {
    file: UNTIL_ACTIVE,
    describes: "an app in the background counts as in front",
    find: 'currentState === "inactive" || currentState === "background"',
    replace: 'currentState === "inactive"',
  },
  {
    file: UNTIL_ACTIVE,
    describes: "an app that is on its way out counts as in front",
    find: 'currentState === "inactive" || currentState === "background"',
    replace: 'currentState === "background"',
  },
  {
    file: UNTIL_ACTIVE,
    describes: "a phone that does not say where the app is never asks",
    find: 'currentState === "inactive" || currentState === "background"',
    replace: 'currentState !== "active"',
  },
  {
    file: UNTIL_ACTIVE,
    describes: "any change of the app is taken for coming back",
    find: 'if (state === "active") {',
    replace: 'if (state !== "") {',
  },
  {
    file: UNTIL_ACTIVE,
    describes: "every prompt on an iPhone leaves a listener behind",
    find: "        subscription.remove();\n",
    replace: "",
  },
  {
    file: LOCATION,
    describes: "a prompt that is still open is given up",
    find: "const MOST_CALLS = 6;",
    replace: "const MOST_CALLS = 1;",
  },
  {
    file: LOCATION,
    describes: "a place that takes long is looked for again and again",
    find: 'return status?.state === "prompt";',
    replace: "return true;",
  },
  {
    file: FORBIDDEN,
    describes: "a page without https offers a button for the location",
    find: "isSecureContext === false ||",
    replace: "",
  },
  {
    file: FORBIDDEN,
    describes: "a page offers what its server forbids",
    find: "document?.featurePolicy?.allowsFeature(name) === false",
    replace: "false",
  },
  {
    file: EXPO_SOURCES,
    describes: "photos on Android ask for music too",
    find: "module.requestPermissionsAsync(false, media)",
    replace: "module.requestPermissionsAsync()",
  },
  {
    file: EXPO_SOURCES,
    describes: "photos on Android are read together with music",
    find: "module.getPermissionsAsync(false, media)",
    replace: "module.getPermissionsAsync()",
  },
  {
    file: EXPO_SOURCES,
    describes: "an app without videos cannot choose more photos",
    find: "module.presentPermissionsPicker(media)",
    replace: "module.presentPermissionsPicker()",
  },
  {
    file: FOR_MEDIA,
    describes: "an app without videos gets no photos",
    find: 'return call(["photo"]);',
    replace: 'return call(["photo", "video"]);',
  },
  {
    file: EXACT,
    describes: "a location is rough because the app did not name a handler",
    find: "      return true;\n",
    replace: "      return false;\n",
  },
  {
    file: EXACT,
    describes: "an accuracy that cannot be read counts as exact",
    find: "    throw error;\n",
    replace: "    return true;\n",
  },
  {
    file: IOS,
    describes: "a yes to Bluetooth is lost while it is switched off",
    find: "          await bluetooth.ask();\n\n          return bluetooth.read();",
    replace: "          return bluetooth.ask();",
  },
  {
    file: NAMES,
    describes: "an iPhone before iOS 17 has no reason for the calendar",
    find: '      "NSCalendarsUsageDescription",\n',
    replace: "",
  },
  {
    file: IRIS,
    describes:
      "somebody is asked for the microphone although the camera is probably blocked",
    find: "new Set([...doubtful, ...missing])",
    replace: "missing",
  },
  {
    file: IRIS,
    describes: "nobody notices that the location is probably blocked",
    find: "if (need !== undefined && this.#isInDoubt(need)) {",
    replace: "if (false) {",
  },
  {
    file: GUESS,
    describes: "a block that a phone only remembers is believed",
    find: 'if (answer.status === "askable" || answer.status === "blocked") {',
    replace: 'if (answer.status === "askable") {',
  },
  {
    file: DOUBT,
    describes: "Expo is sure of a block that somebody took back",
    find: 'return { status: "blocked", proof: "none" };',
    replace: 'return { status: "blocked" };',
  },
  {
    file: DOUBT,
    describes: "a first prompt that somebody closed is a block",
    find: 'wasClosed = isFirst && answer.status === "blocked";',
    replace: "wasClosed = false;",
  },
  {
    file: DOUBT,
    describes: "a prompt that somebody closed is a block when the app wakes up",
    find: '      if (wasClosed) {\n        return { status: "askable", proof: "none" };\n      }\n\n      return { status: "blocked", proof: "none" };',
    replace: '      return { status: "blocked", proof: "none" };',
  },
  {
    file: DOUBT,
    describes: "a button that opens no prompt never leads to Settings",
    find: 'isFirst && answer.status === "blocked"',
    replace: 'answer.status === "blocked"',
  },
  {
    file: DOUBT,
    describes: "whatever somebody answers to a first prompt, it was closed",
    find: 'isFirst && answer.status === "blocked"',
    replace: "isFirst",
  },
  {
    file: IS_NEW,
    describes: "a prompt that offers never to ask again was only closed",
    find: 'response?.status === "undetermined"',
    replace: "response !== null",
  },
  {
    file: IS_NEW,
    describes:
      "a block that Expo knew before was a prompt that somebody closed",
    find: " && response.canAskAgain",
    replace: "",
  },
  {
    file: IS_ANDROID,
    describes: "an iPhone doubts its blocks",
    find: "    return false;",
    replace: "    return true;",
  },
  {
    file: IS_ANDROID,
    describes: "Expo opens a prompt when a page is loaded",
    find: 'OS === "macos" || OS === "web" || OS === "windows"',
    replace: 'OS === "macos" || OS === "windows"',
  },
  {
    file: NAMES,
    describes: "every app with photos needs the videos too",
    find: '"READ_MEDIA_IMAGES", "READ_MEDIA_VISUAL_USER_SELECTED"',
    replace:
      '"READ_MEDIA_IMAGES", "READ_MEDIA_VISUAL_USER_SELECTED", "READ_MEDIA_VIDEO"',
  },
  {
    file: IRIS,
    describes: "a silent platform looks like misuse",
    find: 'code: "NO_ANSWER"',
    replace: 'code: "INVALID_CONFIGURATION"',
  },
  {
    file: PLUGIN,
    describes: "an old text in the config hides the reason",
    find: "{ ...config.ios?.infoPlist, ...native.ios.infoPlist }",
    replace: "{ ...native.ios.infoPlist, ...config.ios?.infoPlist }",
  },
  {
    file: PLUGIN,
    describes: "the plugin drops what else the app needs on Android",
    find: "...(config.android?.permissions ?? []),",
    replace: "",
  },
  {
    file: PLUGIN,
    describes: "the plugin drops the bundle identifier",
    find: "      ...config.ios,\n",
    replace: "",
  },
  {
    file: CHECK_IOS,
    describes: "a prompt with another reason is fine",
    find: "if (text !== reason) {",
    replace: "if (false) {",
  },
  {
    file: CHECK_IOS,
    describes: "a missing reason is fine",
    find: "if (text === undefined) {",
    replace: "if (false) {",
  },
  {
    file: CHECK_ANDROID,
    describes: "a line for old phones is enough for a new one",
    find: "if (!isNamed(missing, Infinity)) {",
    replace: "if (!isNamed(missing, 1)) {",
  },
  {
    file: CHECK_ANDROID,
    describes: "an app for new phones needs the lines for old ones",
    find: "older === undefined || older.until < oldest",
    replace: "older === undefined",
  },
  {
    file: CHECK_ANDROID,
    describes: "nobody hears about older phones",
    find: "if (!isNamed(older.name, older.until)) {",
    replace: "if (false) {",
  },
  {
    file: READ_XML,
    describes: "a line in a comment counts",
    find: "[SKIPPED, CDATA, END, START, TEXT]",
    replace: "[CDATA, END, START, TEXT]",
  },
  {
    file: READ_IOS,
    describes: "a file that nobody can read looks empty",
    find: 'if (plist?.name !== "plist") {',
    replace: "if (plist === null) {",
  },
  {
    file: READ_XML,
    describes: "a reason that is written as it is looks empty",
    find: 'raw = "", closed',
    replace: "raw: _raw, closed",
  },
  {
    file: READ_XML,
    describes: "a file that was cut off is read by halves",
    find: "if (current !== top) {",
    replace: "if (false) {",
  },
  {
    file: READ_XML,
    describes: "tags that are mixed up are read all the same",
    find: "if (closed !== current.name) {",
    replace: "if (false) {",
  },
  {
    file: READ_XML,
    describes: "a tag that ends itself holds everything after it",
    find: 'if (!rest.endsWith("/")) {',
    replace: "if (true) {",
  },
  {
    file: READ_XML,
    describes: "a bracket in an attribute ends the tag",
    find: `(?:[^>"']|"[^"]*"|'[^']*')*`,
    replace: "[^>]*",
  },
  {
    file: READ_XML,
    describes: "an attribute in single quotes is empty",
    find: "double ?? single",
    replace: 'double ?? ""',
  },
  {
    file: READ_ANDROID,
    describes: "any file is an Android manifest",
    find: 'if (manifest?.name !== "manifest") {',
    replace: "if (manifest === undefined) {",
  },
  {
    file: READ_ANDROID,
    describes: "every tag that has a name is a permission",
    find: "!tags.includes(tag) || ",
    replace: "",
  },
  {
    file: READ_ANDROID,
    describes: "a line that another one takes out counts",
    find: 'attributes.get("tools:node") === "remove"',
    replace: "false",
  },
  {
    file: READ_ANDROID,
    describes: "the version of a line is not read",
    find: "last === undefined ? Infinity : parseInt(last, 10)",
    replace: "Infinity",
  },
  {
    file: CHECK_PLAY,
    describes: "Google Play is never mentioned",
    find: "!explained.has(kind)",
    replace: "false",
  },
  {
    file: CHECK_PLAY,
    describes: "Google Play is mentioned after somebody explained it",
    find: " && !explained.has(kind)",
    replace: "",
  },
  {
    file: CHECK_PLAY,
    describes: "Google Play is mentioned for what the app never asks for",
    find: "Object.hasOwn(permissions, kind) && ",
    replace: "",
  },
  {
    file: DECODE,
    describes: "an ampersand in a reason is another reason",
    find: 'names.get(name ?? "") ?? whole',
    replace: "whole",
  },
  {
    file: CHECK_ALL,
    describes: "the manifest is not read",
    find: "if (manifest !== undefined) {",
    replace: "if (false) {",
  },
  {
    file: SIMULATED,
    describes: "after a simulated block Android stays blocked",
    find: 'if (this.#isLetGo && answer.status === "askable") {',
    replace: "if (false) {",
  },
  {
    file: SIMULATED,
    describes: "a prompt that nobody answered in the panel never ends",
    find: "    this.#answer?.();\n",
    replace: "",
  },
  {
    file: SIMULATED,
    describes: "a prompt in the panel stays there after the answer",
    find: "    this.#answer = null;\n  }\n}",
    replace: "  }\n}",
  },
  {
    file: SIMULATED,
    describes: "the phone's prompt wins over the panel",
    find: "      return this.#held ?? answer;",
    replace: "      return answer;",
  },
  {
    file: SIMULATED,
    describes: "a simulated permission is allowed without a prompt",
    find: 'if (this.#held.status === "askable") {',
    replace: "if (false) {",
  },
  {
    file: SIMULATED,
    describes: "a part cannot be changed in the panel",
    find: 'if (this.#held.status === "limited") {',
    replace: "if (false) {",
  },
  {
    file: SIMULATOR,
    describes: "a real prompt asks for a simulated permission too",
    find: "(kind) => simulated.get(kind)?.held === undefined",
    replace: "() => true",
  },
  {
    file: SIMULATOR,
    describes: "a real prompt for two wins over the panel",
    find: "if (source?.held !== undefined) {\n            answers[kind]",
    replace: "if (false) {\n            answers[kind]",
  },
  {
    file: SIMULATOR,
    describes: "the simulator listens for ever",
    find: "          looks.delete(look);\n          stop();",
    replace: "          looks.delete(look);",
  },
  {
    file: SIMULATOR,
    describes: "the screen hears of the panel only when somebody comes back",
    find: '      look("returned");\n',
    replace: "",
  },
  {
    file: SIMULATOR,
    describes: "the queue of the adapter is lost",
    find: "      queue,\n",
    replace: "",
  },
  {
    file: SIMULATOR,
    describes: "the panel does not hear that the app asks",
    find: "asked.push(kind);",
    replace: "",
  },
  {
    file: SIMULATOR,
    describes: "giving back what nobody holds wakes everybody up",
    find: "if (source?.held === undefined) {\n        return;\n      }",
    replace: "if (source === undefined) {\n        return;\n      }",
  },
  {
    file: EXPLAIN,
    describes: "an SDK that never answers is blamed on whoever did not start",
    find: "return silences[state];",
    replace: "return silences.idle;",
  },
  {
    file: EXPLAIN,
    describes: "an explanation tells of other permissions too",
    find: "(event) => event.kind === kind",
    replace: "() => true",
  },
  {
    file: EXPLAIN,
    describes: "nobody hears that Iris was not started",
    find: "if (events.length === 0) {",
    replace: "if (false) {",
  },
  {
    file: IN_STATE,
    describes: "the gallery shows a prompt as askable",
    find: 'if (status === "asking") {\n      await',
    replace: "if (false) {\n      await",
  },
  {
    file: STATUSES,
    describes: "the panel offers a state that no platform answers",
    find: 'status === "unknown" || status === "asking"',
    replace: "false",
  },
  {
    file: ROW,
    describes: "the panel does not say that the app asks",
    find: "asked.includes(kind)",
    replace: "false",
  },
  {
    file: SIMULATOR,
    describes:
      "after a real prompt for two a hidden block is believed to be gone",
    find: "          source.hearReal();\n",
    replace: "",
  },
  {
    file: READ_ANDROID,
    describes: "the narrower one of two lines counts",
    find: "Math.max(version, versions.get(name) ?? 0)",
    replace: "version",
  },
  {
    file: TRACKED,
    describes: "an error of the SDK leaves no trace",
    find: "      this.#readError = error;\n",
    replace: "",
  },
  {
    file: TRACKED,
    describes: "a read that begins later takes the cause away",
    find: "      const answer = await this.#options.source.read();\n",
    replace:
      "      this.#readError = undefined;\n\n      const answer = await this.#options.source.read();\n",
  },
  {
    file: TRACKED,
    describes: "a change that was reported while the prompt was open is lost",
    find: "      if (!isOutdated) {\n",
    replace: "      if (!isOutdated || isOutdated) {\n",
  },
  {
    file: TRACKED,
    describes: "a sure answer is looked up again",
    find: "this.#isReportedAsChanged && isGuess(answer);",
    replace: "this.#isReportedAsChanged;",
  },
  {
    file: TRACKED,
    describes: "every guess is looked up again",
    find: "this.#isReportedAsChanged && isGuess(answer);",
    replace: "isGuess(answer);",
  },
  {
    file: TRACKED,
    describes: "whoever asked hears the guess, and not what is so",
    find: "      return this.#prompt ?? this.get();\n",
    replace: "      return state;\n",
  },
  {
    file: TRACKED,
    describes: "whoever asked hears that another prompt is open",
    find: "      return this.#prompt ?? this.get();\n",
    replace: "      return this.get();\n",
  },
  {
    file: TRACKED,
    describes: "a block that the platform repeats is called a silence",
    find: "    if (state.status === this.get().status) {\n",
    replace: "    if (state.status === this.get().status && !isGuess) {\n",
  },
  {
    file: PLUGIN,
    describes: "another plugin has the last word over Info.plist",
    find: "modResults: { ...before.modResults, ...native.ios.infoPlist }",
    replace: "modResults: { ...native.ios.infoPlist, ...before.modResults }",
  },
  {
    file: PLUGIN,
    describes: "the mods of the plugins before are lost",
    find: "(await previousInfoPlist?.(mod)) ?? mod",
    replace: "mod",
  },
  {
    file: PLUGIN,
    describes: "the manifest mods of the plugins before are lost",
    find: "(await previousManifest?.(mod)) ?? mod",
    replace: "mod",
  },
  {
    file: PLUGIN,
    describes: "the other mods of Android are lost",
    find: "{ ...mods?.android, manifest }",
    replace: "{ manifest }",
  },
  {
    file: PLUGIN,
    describes: "what the app blocks with its whole name is there",
    find: "        !blocked.includes(name) &&\n",
    replace: "",
  },
  {
    file: PLUGIN,
    describes: "what the app blocks with a short name is there",
    find: '!blocked.includes(name.replace("android.permission.", ""))',
    replace: "true",
  },
  {
    file: PLUGIN,
    describes: "the rest of the manifest is lost",
    find: "          ...before.modResults.manifest,\n",
    replace: "",
  },
  {
    file: FOR_EVERY_PHONE,
    describes: "another plugin takes away a declared line",
    find: 'if (attributes["tools:node"] === "remove") {',
    replace: "if (false) {",
  },
  {
    file: FOR_EVERY_PHONE,
    describes: "a declared line that was taken away does not come back",
    find: "return [...named, ...added];",
    replace: "return named;",
  },
  {
    file: FOR_EVERY_PHONE,
    describes: "a declared line is there twice",
    find: "    missing.delete(name);\n",
    replace: "",
  },
  {
    file: FOR_EVERY_PHONE,
    describes: "a declared line is only for older phones",
    find: "(attribute) => !attribute.includes(LIMIT),",
    replace: "() => true,",
  },
  {
    file: FOR_EVERY_PHONE,
    describes: "a line replaces a limit that it does not have",
    find: "!attribute.includes(LIMIT)",
    replace: "attribute[0] !== LIMIT",
  },
  {
    file: FOR_EVERY_PHONE,
    describes: "what the app does not declare is allowed too",
    find: "if (name === undefined || !names.includes(name)) {",
    replace: "if (name === undefined) {",
  },
  {
    file: PLUGIN,
    describes: "the other mods of an iPhone are lost",
    find: "{ ...mods?.ios, infoPlist }",
    replace: "{ infoPlist }",
  },
  {
    file: SIMULATED,
    describes: "a read that was under way wins over the panel",
    find: "return this.#held ?? this.#confirm(answer);",
    replace: "return this.#confirm(answer);",
  },
  {
    file: SIMULATED,
    describes: "a prompt that breaks wins over the panel",
    find: "      if (this.#held === null) {\n        throw error;\n      }\n\n      return this.#held;",
    replace: "      throw error;",
  },
  {
    file: SIMULATOR,
    describes: "the answers of the phone are written over",
    find: "{ ...(await askReal()) }",
    replace: "await askReal()",
  },
  {
    file: EXPLAIN,
    describes: "a history that was cut off asks who started it",
    find: 'if (status !== "unknown") {',
    replace: "if (false) {",
  },
  {
    file: EXPLAIN,
    describes: "what blocked the location is left out",
    find: "event.kind === kind || event.kind === leader",
    replace: "event.kind === kind",
  },
  {
    file: IN_STATE,
    describes: "a gallery that comes back answers its own prompt",
    find: 'status === "unknown" || iris.status.get().state !== "idle"',
    replace: 'status === "unknown"',
  },
  {
    file: CHECK_IOS,
    describes: "a line for older iPhones sounds as if every one needs it",
    find: "if (olderKeys.includes(name)) {",
    replace: "if (false) {",
  },
  {
    file: TRACKED,
    describes: "a read that fails is not in the history",
    find: '      this.#options.record({\n        status: this.get().status,\n        because: "read failed",\n      });\n\n',
    replace: "",
  },
  {
    file: TRACKED,
    describes: "a failed read that was overtaken is in the history",
    find: "    if (turn !== this.#turn) {\n      return true;\n    }\n\n    if (reading === null) {\n",
    replace:
      "    if (reading !== null && turn !== this.#turn) {\n      return true;\n    }\n\n    if (reading === null) {\n",
  },
  {
    file: IRIS,
    describes: "the cause belongs to another permission",
    find: "permissions[looks.indexOf(false)]?.readError",
    replace:
      "permissions.find(({ readError }) => readError !== undefined)?.readError",
  },
  {
    file: READ_PODS,
    describes: "a name in a comment counts",
    find: 'text.replace(COMMENT, "")',
    replace: "text",
  },
  {
    file: READ_PODS,
    describes: "the first call of setup_permissions counts",
    find: "calls.at(-1)",
    replace: "calls.at(0)",
  },
  {
    file: READ_PODS,
    describes: "a list of words is not read",
    find: "return [...readQuoted(quoted), ...words.split(/\\s+/)];",
    replace: "return readQuoted(quoted);",
  },
  {
    file: READ_PODS,
    describes: "a call in a block of comments counts",
    find: "^=begin\\b[\\s\\S]+?^=end\\b|",
    replace: "",
  },
  {
    file: READ_PODS,
    describes: "only the Podfile is read",
    find: 'file.endsWith(".json")',
    replace: "false",
  },
  {
    file: CHECK_PODS,
    describes: "every kind is missing, also what the app does not declare",
    find: "if (!(kind in permissions)) {",
    replace: "if (false) {",
  },
  {
    file: CHECK_PODS,
    describes: "a forgotten accuracy sounds like a missing location",
    find: 'if (name === "LocationAccuracy") {',
    replace: "if (false) {",
  },
  {
    file: CHECK_ALL,
    describes: "nobody reads the Podfile",
    find: "if (podfile !== undefined) {",
    replace: 'if (podfile === "") {',
  },
  {
    file: SIMULATOR,
    describes:
      "a real prompt for two that breaks is an error, although both were picked",
    find: "if (covered.every(({ held }) => held !== undefined)) {",
    replace: "if (false) {",
  },
  {
    file: SIMULATOR,
    describes:
      "a real prompt for two that breaks is no error, because one was picked",
    find: "covered.every(",
    replace: "covered.some(",
  },
  {
    file: BEHAVIORS,
    describes: "the Chrome of the mock keeps a change to itself",
    find: "reportsChanges: true",
    replace: "reportsChanges: false",
  },
  {
    file: BEHAVIORS,
    describes: "the iPhone of the mock has a button for all photos",
    find: "offersTheRest: false",
    replace: "offersTheRest: true",
  },
  {
    file: BEHAVIORS,
    describes: "the iPhone of the mock opens a prompt for the exact location",
    find: 'changedInSettings: ["location"]',
    replace: "changedInSettings: []",
  },
  {
    file: MOCK,
    describes: "the mock changes a part without asking the person",
    find: "if (permission.isPartial && !isChangedInSettings) {",
    replace: "if (false) {",
  },
  {
    file: MOCK,
    describes: "the mock opens a prompt to change what is no part",
    find: "if (permission.isPartial && !isChangedInSettings) {",
    replace: "if (!isChangedInSettings) {",
  },
  {
    file: KIT,
    describes: "the kit lets an adapter guess after a yes",
    find: "      expect(read.status, `${kind}, read after asking`).toBe(status);\n",
    replace:
      '      if (read.status !== "askable" || read.proof !== "none") {\n        expect(read.status, `${kind}, read after asking`).toBe(status);\n      }\n',
  },
  {
    file: KIT,
    describes: "the kit does not notice a prompt for what nobody wants",
    find: ").not.toContain(kind);\n    }\n\n    const answers",
    replace: ");\n    }\n\n    const answers",
  },
  {
    file: KIT,
    describes: "the kit does not care why an adapter looks again",
    find: 'expect(new Set(causes)).toEqual(new Set(["returned"]));',
    replace: "expect(causes.length).toBeGreaterThan(0);",
  },
  {
    file: KIT,
    describes: "the kit asks for the background before the location",
    find: "of listInOrder(adapter.sources)",
    replace: "of Object.entries(adapter.sources)",
  },
  {
    file: GROUP,
    describes: 'the old button of a group says "asking" and does not wait',
    find: "return this.#options.wait(this.get);",
    replace: "return Promise.resolve(group);",
  },
  {
    file: MOCK,
    describes:
      "the browser of the mock asks for the microphone after the camera",
    find: "...(behavior.together.length > 0 && { together: findTogether }),",
    replace: "",
  },
  {
    file: MOCK,
    describes: "the mock asks for the microphone although nobody wants it",
    find: "if (permission === undefined || !wanted.includes(kind)) {",
    replace: "if (permission === undefined) {",
  },
  {
    file: MOCK_TOGETHER,
    describes:
      "the mock asks for the microphone although the camera is blocked",
    find: "if (asked.length > 0 && !isRefused) {",
    replace: "if (asked.length > 0) {",
  },
  {
    file: MOCK_TOGETHER,
    describes: "the mock asks again for what was allowed",
    find: "const asked = members.filter(([, { canPrompt }]) => canPrompt);",
    replace: "const asked = members;",
  },
  {
    file: MOCK_TOGETHER,
    describes: "the mock does not admit a block after one prompt for two",
    find: "      permission.admit();\n",
    replace: "",
  },
  {
    file: MOCK_PROMPTS,
    describes: "the mock shows two prompts at once",
    find: "if (this.#open !== null) {",
    replace: "if (false) {",
  },
  {
    file: BROWSER_ADAPTER,
    describes: "the adapter for a page starts on a phone",
    find: 'if (navigator.product === "ReactNative") {',
    replace: "if (false) {",
  },
];
