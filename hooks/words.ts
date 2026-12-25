// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import type { ProofWarning } from './proof.ts'
import type { AgentTreeCorrectionState, AgentTreeLogEntry, AgentTreeLogSource, AgentTreePart, AgentTreePhase, AgentTreeStatus, AgentTreeTab } from '../types'
import type { LookRow } from './looks.ts'
import { DEFAULT_LOOK, LOOK_OPTIONS } from './looks.ts'
import type { CacheCause } from './model.ts'
import type { WaitReason } from './peers.ts'
import { effortLabel, familyLabel, fmtDuration, fmtAmount, toolKind } from './model.ts'
import type { Holiday } from './holiday.ts'

export type Lang = 'de' | 'en'

export type Words = {
  working: string
  idle: string
  main: string
  agents: string
  phase: Record<AgentTreePhase, string>
  status: Record<AgentTreeStatus, string>
  mainEnd: Record<AgentTreeStatus, string>
  running: (n: number) => string
  done: string
  effortNone: string
  context: string
  contextNone: string
  round: string
  noRound: string
  toAgents: string
  model: string
  standard: string
  noAgents: string
  back: string
  waiting: string
  ready: string
  answers: (n: number) => string
  tools: string
  under: string
  more: (n: number, running: number) => string
  earlier: (n: number) => string
  duration: string
  cache: string
  cacheTtl: Record<'5m' | '1h', string>
  cacheNone: string
  cacheWarm: (minutes: number) => string
  cacheCold: string
  compactIn: (tokens: string) => string
  compactAt: (tokens: string) => string
  compactCooling: (minutes: number, tokens: string) => string
  compactNow: string
  compactBusy: string
  compactDone: (before: string, after: string) => string
  compactSkipped: (reason: string) => string
  peerSince: (folder: string, time: string) => string
  cacheHolds: (tokens: string) => string
  cacheAgain: (tokens: string) => string
  cacheWhy: (cause: string) => string
  cacheCause: Record<CacheCause, string>
  waitsFor: Record<WaitReason, string>
  peerWaitToast: (folder: string, reason: string) => string
  failedCount: (n: number) => string
  usageEffort: string
  usageTokens: string
  quiet: (time: string) => string
  localName: string
  localSetupLine: string
  localNone: string
  localSearching: string
  localChoose: (n: number) => string
  localSearchAgain: string
  localGuide: string
  localSetup: string
  localWorking: string
  localModes: Record<'off' | 'ask' | 'auto', string>
  localModeToast: (mode: string) => string
  localChosenToast: (model: string, mode: string) => string
  localGuideToast: (url: string) => string
  localSetupPrompt: string
  localCalls: (n: number) => string
  localFails: (n: number) => string
  localHint: string
  localOff: string
  localNoPrompt: string
  localFailed: (url: string, status: number | undefined, reason?: string) => string
  limitRest: (time: string) => string
  minutes: (n: number) => string
  hoursMinutes: (h: number, m: number) => string
  usageSummary: string
  usageTotal: string
  usageAgents: (n: number) => string
  peerHere: string
  peerOthers: string
  peerNone: string
  peerClashTitle: string
  peerNotesTitle: string
  peerTake: string
  peerAgents: (n: number) => string
  peerDirty: (n: number) => string
  peerAgo: (time: string) => string
  peerClashLine: (name: string, folder: string) => string
  peerClashToast: (name: string, folder: string) => string
  peerNoteToast: (folder: string, name: string) => string
  peerNotesToast: (folder: string, count: number) => string
  peerNotePrompt: (folder: string, path: string) => string
  peerNoteFilled: string
  log: string
  logEmpty: string
  source: Record<AgentTreeLogSource, string>
  pickerFor: (name: string) => string
  effortFor: string
  mainEffortFor: string
  mainEffortHint: readonly string[]
  mainModelFor: string
  mainModelHint: string
  mainModelUnavailable: string
  effortNextMessage: string
  newAgents: string
  help: readonly string[]
  tips: readonly string[]
  tabs: Record<AgentTreeTab, string>
  fullReport: string
  helpKeys: string
  helpFast: string
  helpCompact: string
  helpControl: string
  helpControlLines: readonly string[]
  helpSize: string
  helpSizeLines: readonly string[]
  helpGlyphs: string
  helpCommands: string
  helpGuide: string
  quoted: (text: string) => string
  helpVersion: string
  helpCodeMode: string
  guideUrl: string
  filesNone: string
  filesClash: string
  logAll: string
  logOrder: string
  logEntries: (count: number) => string
  logQuestionSize: (count: number) => string
  logHint: string
  task: string
  reply: string
  loading: string
  close: string
  noReply: string
  noAccess: string
  contextShort: string
  cost: (usd: number) => string
  decimal: string
  percent: (p: number) => string
  latest: string
  stopping: string
  stopAnswer: (tools: number) => string
  writeWord: string
  writeHint: (label: string) => string
  writeSent: (label: string) => string
  writeFailed: (label: string) => string
  writeUnknown: (id: string) => string
  writeEmpty: (label: string) => string
  writeNoPrompt: string
  savedChoice: (label: string) => string
  savedMainEffort: (label: string) => string
  limitKind: (kind: string) => string
  limitReset: (time: string) => string
  locale: string
  introModel: (model: string) => string
  introSubAgents: (choice: string) => string
  introLimits: (limits: string) => string
  introPlaying: string
  introSkip: string
  holidayGreeting: (holiday: Holiday, year: number) => string
  noticeUpdated: string
  noticeContinue: string
  correctionFrame: (text: string, tool: string) => string
  correctionFrameCode: (text: string) => string
  codeModeTag: string
  mainNote: (agent: string, text: string) => string
  mainNoteLost: (agent: string) => string
  correctionWaiting: (tool: string) => string
  correctionFailedStatus: string
  correctionLabel: string
  correction: Record<AgentTreeCorrectionState, string>
  toolWords: Record<string, string>
  activity: {
    read: (x: string) => string
    change: (x: string) => string
    search: (x: string) => string
    searchCode: string
    run: (x: string) => string
    web: (x: string) => string
    webSearch: string
    agent: string
  }
  actionHint: string
  actionHintRow: string
  stopButton: string
  proofFiles: (n: number) => string
  proofLine: (files: number, isTested: boolean) => string
  proofTests: string
  proofShell: string
  proofShellLine: string
  notifyNone: string
  proofShort: Record<ProofWarning, string>
  proofWarn: Record<ProofWarning, (names: string) => string>
  nudgeButton: string
  nudge: Record<ProofWarning, (names: string) => string>
  costLimitFor: string
  costLimitOff: string
  costLimitSaid: (usd: number | undefined) => string
  money: (usd: number) => string
  brakeWaits: string
  brakeLoop: (name: string, times: number) => string
  brakeCost: (name: string, usd: string) => string
  brakeGoOn: string
  brakeStop: string
  brakeSaid: (text: string) => string
  brakeRetry: string
  notifyLoop: (name: string) => string
  notifyCost: (name: string) => string
  notifyQuiet: (folder: string, names: readonly string[], minutes: number) => string
  notifyWaits: (folder: string, reason: string, minutes: number) => string
  writeButton: string
  detailsButton: string
  readFiles: string
  changedFiles: string
  alsoChanges: (file: string, other: string) => string
  changedFirst: (file: string, other: string) => string
  feedback: {
    modelPending: (x: string) => string
    modelDone: (x: string) => string
    effortPending: (x: string) => string
    effortDone: (x: string) => string
    mainEffortPending: (x: string) => string
    writePending: string
    writeDone: string
    writeFailed: string
    stopPending: string
    stopDone: string
  }
  subModel: string
  fastOn: string
  fastOff: string
  fastUnavailable: string
  fastUnchanged: string
  starHint: string
  starAsk: string
  starUrl: string
  starAskOff: string
  updateInstalled: (version: string) => string
  updateFailed: (version: string, command: string) => string
  look: string
  lookRow: Record<LookRow, string>
  lookOption: { [R in LookRow]: Record<(typeof LOOK_OPTIONS)[R][number], string> }
  lookReset: string
  lookParts: string
  part: Record<AgentTreePart, string>
  lookThemeNote: (scheme: string) => string
  saveFailed: string
  waitingForMessage: string
  lookSet: (row: string, option: string) => string
  lookUnknown: (name: string, row: string, options: string) => string
  commandDescription: string
  commandHint: string
  commandUnknown: (arg: string) => string
  lookResetDone: string
  opened: (count: number) => string
  closedText: string
  cleared: string
  notOpened: (reason: string) => string
  commandFailed: string
  lines: {
    turn: (d: Record<string, string | number>) => string
    local: (d: Record<string, string | number>) => string
    mainDone: (d: Record<string, string | number>) => string
    agentStarted: (d: Record<string, string | number>) => string
    workflowStarted: (d: Record<string, string | number>) => string
    agentEnded: (d: Record<string, string | number>) => string
    workflowDone: (d: Record<string, string | number>) => string
    resumed: (d: Record<string, string | number>) => string
    adopted: (d: Record<string, string | number>) => string
    choice: (d: Record<string, string | number>) => string
    effort: (d: Record<string, string | number>) => string
    stopRequested: (d: Record<string, string | number>) => string
    correction: (d: Record<string, string | number>) => string
    correctionFailed: (d: Record<string, string | number>) => string
    correctionResent: (d: Record<string, string | number>) => string
  }
}

export const familyOr = (family: string | number | undefined, standard: string) => (family ? familyLabel(String(family)) : standard)

export const WORDS: Record<Lang, Words> = {
  de: {
    working: 'ARBEITET',
    idle: 'BEREIT',
    main: 'Hauptsitzung',
    agents: 'Unteragenten',
    phase: { idle: 'bereit', planning: 'plant und entscheidet', delegating: 'wartet auf Unteragenten', reviewing: 'prüft und verifiziert' },
    status: { running: 'läuft', done: 'fertig', failed: 'fehlgeschlagen', stopped: 'gestoppt' },
    mainEnd: { running: 'läuft', done: 'fertig', failed: 'fehlgeschlagen', stopped: 'abgebrochen' },
    running: n => `${n} ${n === 1 ? 'läuft' : 'laufen'}`,
    done: 'fertig',
    effortNone: 'ohne Effort-Stufe',
    context: 'Kontext',
    contextNone: 'Kontext noch nicht gemessen',
    round: 'Runde',
    noRound: 'noch keine Runde',
    toAgents: 'an Unteragenten',
    model: 'Modell',
    standard: 'Standard',
    noAgents: 'noch keine Unteragenten',
    back: 'zurück zur Hauptsitzung',
    waiting: 'wartet auf Antworten',
    ready: 'bereit',
    answers: n => `${n} ${n === 1 ? 'Antwort' : 'Antworten'}`,
    tools: 'Werkzeuge',
    under: 'unter',
    more: (n, r) => `+${n} ${n === 1 ? 'weiterer' : 'weitere'}${r > 0 ? `, ${r} davon ${r === 1 ? 'läuft' : 'laufen'}` : ' beendet'}`,
    earlier: n => `aus früheren Runden: ${n} ${n === 1 ? 'Agent' : 'Agenten'}`,
    duration: 'Dauer',
    cache: 'Prompt-Cache',
    cacheTtl: { '5m': '5 min', '1h': '1 h' },
    cacheNone: 'noch leer',
    cacheWarm: n => `warm, noch ${n} min`,
    cacheCold: 'abgelaufen',
    compactIn: amount => `Auto-Compact in ${amount} Tokens`,
    compactAt: amount => `Auto-Compact ab ${amount}`,
    compactCooling: (minutes, amount) => `Prompt-Cache endet in ${minutes} min, Kontext ${amount}`,
    compactNow: 'jetzt verdichten',
    compactBusy: 'Kontext wird verdichtet …',
    compactDone: (before, after) => before && after ? `Verdichtet: ${before} → ${after}` : 'Kontext verdichtet',
    compactSkipped: reason => `Nicht verdichtet${reason ? ` (${reason})` : ''}`,
    peerSince: (folder, time) => `${folder} (seit ${time})`,
    cacheHolds: amount => `hält ${amount}`,
    cacheAgain: amount => `liest ${amount} neu`,
    cacheWhy: cause => `neu wegen ${cause}`,
    cacheCause: { model: 'Modell', effort: 'Stufe', tools: 'Tools', system: 'System', history: 'Verlauf', settings: 'Option', expired: 'Zeit', server: 'Server' },
    waitsFor: { permission: 'wartet auf deine Freigabe', input: 'wartet auf deine Antwort', dialog: 'wartet: Dialog offen', other: 'wartet auf dich' },
    peerWaitToast: (folder, reason) => `Agent Tree: ${folder} ${reason}`,
    failedCount: n => `${n} Fehler`,
    usageEffort: 'Stufe',
    usageTokens: 'Tokens',
    quiet: time => `still seit ${time}`,
    localName: 'Lokales Modell',
    localSetupLine: 'Lokales Modell einrichten ▾',
    localNone: 'kein lokaler Server gefunden (Ollama, LM Studio)',
    localSearching: 'suche Ollama und LM Studio …',
    localChoose: n => (n === 1 ? '1 Modell gefunden, wählen' : `${n} Modelle gefunden, wählen`),
    localSearchAgain: 'erneut suchen',
    localGuide: 'Anleitung',
    localSetup: 'Einrichten lassen',
    localWorking: 'arbeitet …',
    localModes: { off: 'aus', ask: 'auf Zuruf', auto: 'selbstständig' },
    localModeToast: mode => `Lokales Modell: ${mode}`,
    localChosenToast: (model, mode) => `Lokales Modell ${model}, ${mode}`,
    localGuideToast: url => `Link kopiert: ${url}`,
    localSetupPrompt: 'Richte auf diesem Rechner ein lokales Sprachmodell für Agent Tree ein: Prüfe, ob Ollama installiert ist, und installiere es sonst auf dem offiziellen Weg für dieses Betriebssystem. Lade danach ein kleines Modell für einfache Aufgaben, etwa qwen2.5:3b, und starte den Dienst auf 127.0.0.1:11434. Zeig mir jeden Befehl und frag mich vor jedem Schritt.',
    localCalls: n => (n === 1 ? '1 Aufruf' : `${n} Aufrufe`),
    localFails: n => (n === 1 ? '1 Fehler' : `${n} Fehler`),
    localHint: 'Lokales Modell aus: in den Plugin-Optionen ein Modell eintragen (Ollama, LM Studio), dann gibt Claude Code ihm einfache Aufgaben',
    localOff: 'Das lokale Modell ist in dieser Sitzung nicht eingeschaltet.',
    localNoPrompt: 'Der Aufruf braucht einen Text im Feld prompt.',
    localFailed: (url, status, reason) => `Das lokale Modell unter ${url} hat nicht geantwortet${status ? ` (HTTP ${status}${reason ? `: ${reason}` : ''})` : ' (Server nicht erreichbar)'}. Erledige die Aufgabe selbst.`,
    limitRest: time => `bei diesem Tempo voll in ~${time}`,
    minutes: n => `${n} min`,
    hoursMinutes: (h, m) => `${h} h ${m} min`,
    usageSummary: 'Auswertung',
    usageTotal: 'Zusammen',
    usageAgents: n => (n === 1 ? '1 Agent' : `${n} Agenten`),
    peerHere: 'Dieses Terminal',
    peerOthers: 'Andere Terminals',
    peerNone: 'kein anderes Terminal mit Agent Tree offen',
    peerClashTitle: 'Gleiche Datei in zwei Terminals',
    peerNotesTitle: 'Markdown in anderen Terminals geändert',
    peerTake: 'Hier prüfen',
    peerAgents: n => (n === 1 ? '1 Agent läuft' : `${n} Agenten laufen`),
    peerDirty: n => (n === 1 ? '1 Änderung offen' : `${n} Änderungen offen`),
    peerAgo: time => `vor ${time}`,
    peerClashLine: (name, folder) => `${name} · hier und in ${folder}`,
    peerClashToast: (name, folder) => `⚠ ${name} wurde auch im Terminal ${folder} geändert`,
    peerNoteToast: (folder, name) => `Terminal ${folder} hat ${name} geändert, siehe Reiter Fenster`,
    peerNotesToast: (folder, count) => `Terminal ${folder} hat ${count} Markdown-Dateien geändert, siehe Reiter Fenster`,
    peerNotePrompt: (folder, path) => `Im Terminal ${folder} wurde ${path} geändert. Lies die Änderung und prüfe, ob sie auch die Markdown-Dateien dieses Projekts betrifft. Frag mich, bevor du etwas einträgst.`,
    peerNoteFilled: 'Die Frage steht in der Eingabe, Enter schickt sie ab',
    log: 'Sitzungsprotokoll',
    logEmpty: 'noch nichts geschehen',
    source: { session: 'sitzung', main: 'haupt', agent: 'agent', local: 'lokal' },
    pickerFor: name => `Modell für ${name}:`,
    effortFor: 'Denkstufe:',
    mainEffortFor: 'Denkstufe der Hauptsitzung:',
    mainEffortHint: ['ab deiner nächsten Nachricht ·', 'Standard = Einstellung von Claude Code ·', 'bleibt für neue Sitzungen'],
    mainModelFor: 'Modell der Hauptsitzung:',
    mainModelHint: 'Modell: wie /model, gilt auch für neue Sitzungen',
    mainModelUnavailable: 'Agent Tree: /model ist in dieser Sitzung nicht verfügbar',
    effortNextMessage: 'gilt, sobald es eine neue Nachricht bekommt (nur Modelle mit Denkstufe)',
    newAgents: 'neue Unteragenten',
    help: ['ctrl+x tab: Leiste', 'Kasten: wählen', 's: stoppen', 'e: Denkstufe', 'm: Modell', 'a: Aussehen', 'Tab: wandern'],
    tips: [
      'Tipp: Im Verlauf › anklicken: deine Frage oder der Bericht',
      'Tipp: ctrl+x tab, dann Tab und Enter: alles geht ohne Maus',
      'Tipp: Überschrift der Hauptsitzung anklicken: Modell wechseln',
      'Tipp: Reiter Berichte zeigt die ganze Antwort jedes Agenten',
      'Tipp: a öffnet das Aussehen: acht Stile, vier Farbschemata',
      'Tipp: Prompt-Cache: so lange bleibt deine nächste Frage günstig',
      'Tipp: ! am Reiter Fenster: ein anderes Terminal wartet auf dich',
      'Tipp: ⚠ an einem fertigen Agenten? Anklicken, dann „Nachhaken“',
      'Tipp: m hat eine Kostengrenze: dann fragt Agent Tree nach',
      'Tipp: Reiter ? zeigt alle Tasten',
    ],
    tabs: { tree: 'Baum', reports: 'Berichte', files: 'Dateien', log: 'Verlauf', usage: 'Kosten', terminals: 'Fenster', help: '?' },
    fullReport: 'ganzer Bericht ›',
    helpKeys: 'Tasten',
    helpFast: 'f: Fast Mode',
    helpCompact: 'c: Kontext verdichten, sobald die Zeile dazu erscheint',
    helpControl: 'Aufpassen',
    helpControlLines: ['Fertige Agenten zeigen geänderte Dateien und den letzten Testlauf. Bei ⚠ hilft „Nachhaken“.', 'Vor dem vierten gleichen Fehlschlag fragt Agent Tree nach, ebenso an der Kostengrenze unter m.', 'Systemmeldung bei jeder Rückfrage und nach fünf Minuten Warten oder Stille, Minuten in den Optionen.'],
    helpSize: 'Größe',
    helpSizeLines: ['Linke Kante der Leiste mit der Maus ziehen: breiter oder schmaler.', 'Die Breite bleibt für neue Sitzungen.'],
    helpGlyphs: 'Zeichen',
    helpCommands: 'Befehle',
    helpGuide: 'Anleitung',
    quoted: text => `„${text}“`,
    helpVersion: 'Zuletzt neu, Stand',
    helpCodeMode: '„CODE MODE“ im Titel: die Sitzung läuft im Code Mode.',
    guideUrl: 'https://github.com/MikeGT4/agent-tree/tree/main/docs',
    filesNone: 'noch keine Dateien',
    filesClash: 'Gleiche Datei',
    logAll: 'alle',
    logOrder: 'neueste zuerst',
    logEntries: count => (count === 1 ? '1 Eintrag' : `${count} Einträge`),
    logQuestionSize: count => `… · ${count} Zeichen`,
    logHint: 'Zeile mit › anklicken: deine Frage oder den Bericht zeigen',
    task: 'Auftrag',
    reply: 'Antwort',
    loading: 'lädt …',
    close: 'schließen',
    noReply: 'noch keine Antwort',
    noAccess: 'nicht lesbar',
    contextShort: 'Kontext',
    cost: usd => `${usd.toFixed(2).replace('.', ',')} $`,
    decimal: ',',
    percent: p => `${p} %`,
    latest: 'Zuletzt',
    stopping: 'hält an …',
    stopAnswer: n => `Im Agent Tree vom Nutzer gestoppt, nach ${n} ${n === 1 ? 'Werkzeugaufruf' : 'Werkzeugaufrufen'}.`,
    writeWord: 'an',
    writeHint: label => `Agent Tree: Nachricht an ${label} eintippen, Enter schickt sie`,
    writeSent: label => `Nachricht an ${label} geschickt`,
    writeFailed: label => `Nachricht an ${label} nicht zugestellt`,
    writeUnknown: id => `Kein Agent mit der Kennung ${id} in der Leiste`,
    writeEmpty: label => `Text fehlt: /agent-tree an <Kennung> <Text> schickt ihn an ${label}`,
    writeNoPrompt: 'Agent Tree: die Eingabe ist gerade belegt, ein Dialog ist offen',
    savedChoice: label => `Agent Tree: gespeicherte Wahl für Unteragenten: ${label} (m in der Leiste ändert sie)`,
    savedMainEffort: label => `Agent Tree: gespeicherte Denkstufe der Hauptsitzung: ${label} (e in der Leiste ändert sie)`,
    limitKind: kind => (kind === 'five_hour' ? '5 h' : kind === 'seven_day' ? 'Woche' : kind === 'spend_limit' ? 'Budget' : kind),
    limitReset: time => `bis ${time}`,
    locale: 'de-DE',
    introModel: model => `Modell ${model}`,
    introSubAgents: choice => `Unteragenten ${choice}`,
    introLimits: limits => `Limits ${limits}`,
    introPlaying: 'Intro läuft',
    introSkip: 'überspringen',
    holidayGreeting: (holiday, year) =>
      ({
        christmas: 'Frohe Weihnachten!',
        newyear: `Frohes neues Jahr ${year}!`,
        halloween: 'Fröhliches Halloween!',
        easter: 'Frohe Ostern!',
        advent1: 'Einen schönen 1. Advent!',
        advent2: 'Einen schönen 2. Advent!',
        advent3: 'Einen schönen 3. Advent!',
        advent4: 'Einen schönen 4. Advent!',
        nicholas: 'Schönen Nikolaustag!',
        carnival: 'Helau und Alaaf!',
        valentine: 'Schönen Valentinstag!',
      })[holiday],
    noticeUpdated: 'wurde aktualisiert',
    noticeContinue: 'OK',
    correctionFrame: (text, tool) =>
      `Nachricht des Nutzers über Agent Tree: ${text}\n\nSie gilt ab jetzt für deinen Auftrag. Berücksichtige sie bei der weiteren Arbeit und in deinem Bericht über ${tool}.`,
    correctionFrameCode: text =>
      `Nachricht des Nutzers über Agent Tree: ${text}\n\nSie gilt ab jetzt für deinen Auftrag. Berücksichtige sie bei der weiteren Arbeit und in deinem Abschlussbericht.`,
    codeModeTag: 'CODE MODE',
    mainNote: (agent, text) =>
      `Der Nutzer hat dem Unteragenten ${agent} über Agent Tree geschrieben: „${text}“. Sein Ergebnis kann deshalb vom Auftrag abweichen.`,
    mainNoteLost: agent => `Hinweis: Die Nachricht des Nutzers an ${agent} ist nicht mehr angekommen; sein Ergebnis berücksichtigt sie nicht.`,
    correctionWaiting: tool =>
      `Bevor du abschließt: Der Nutzer hat dir eine neue Nachricht geschrieben. Siehst du sie noch nicht, wird sie dir jetzt zugestellt. Setz sie um und ruf danach ${tool} erneut auf, mit einem Bericht, der sie berücksichtigt.`,
    correctionFailedStatus: 'Agent Tree: Korrektur nicht zugestellt',
    correctionLabel: 'Korrektur',
    correction: { sent: 'geschickt', read: 'gelesen', failed: 'nicht zugestellt' },
    toolWords: { SubagentHandback: 'Antwort übergeben', REPL: 'führt Code aus' },
    activity: {
      read: x => `liest ${x}`,
      change: x => `ändert ${x}`,
      search: x => `sucht ${x}`,
      searchCode: 'sucht im Code',
      run: x => `führt ${x} aus`,
      web: x => `liest im Netz ${x}`,
      webSearch: 'sucht im Netz',
      agent: 'startet einen Agenten',
    },
    actionHint: 'Kasten anklicken: stoppen, schreiben, Modell, Denkstufe',
    actionHintRow: 'Zeile anklicken: stoppen, schreiben, Modell, Denkstufe',
    stopButton: 'Stoppen',
    proofFiles: n => `${n} ${n === 1 ? 'Datei' : 'Dateien'}`,
    proofLine: (files, isTested) => (files === 0 ? 'keine Datei geändert' : `${files} ${files === 1 ? 'Datei' : 'Dateien'} geändert${isTested ? ', Tests grün' : ', ohne Testlauf danach'}`),
    proofTests: 'Tests',
    proofShell: 'Shell',
    proofShellLine: 'über die Shell geändert, Tests grün',
    notifyNone: 'Agent Tree: Dein Terminal zeigt keine Systemmeldungen. Unter /config „Local notifications“ auf „terminal_bell“ stellen, dann klingelt es.',
    proofShort: { empty: 'nichts geändert', red: 'Tests rot', missing: 'Datei fehlt', cut: 'abgeschnitten' },
    proofWarn: {
      empty: () => 'meldet eine Änderung, hat aber keine Datei geändert',
      red: () => 'der letzte Testlauf ist fehlgeschlagen',
      missing: names => `nicht auf der Platte: ${names}`,
      cut: () => 'der Bericht wurde abgeschnitten',
    },
    nudgeButton: 'Nachhaken',
    nudge: {
      empty: () => 'Du hast eine Änderung gemeldet, aber in diesem Lauf wurde keine Datei geändert. Sieh nach: Gehört die Änderung zu deinem Auftrag und fehlt sie, hole sie nach. Sonst berichtige deinen Bericht.',
      red: () => 'Dein letzter Testlauf ist fehlgeschlagen. Behebe die Ursache und lass die Tests noch einmal laufen, oder sag klar, was offen ist.',
      missing: names => `Diese Dateien hast du als geschrieben gemeldet, sie liegen aber nicht auf der Platte: ${names}. Sieh nach und schreibe sie noch einmal.`,
      cut: () => 'Dein Bericht wurde abgeschnitten. Fasse das Ergebnis kurz zusammen.',
    },
    costLimitFor: 'Kostengrenze je Agent:',
    costLimitOff: 'aus',
    costLimitSaid: usd => (usd === undefined ? 'Agent Tree: Kostengrenze je Agent aus' : `Agent Tree: Ab ${usd} $ je Agent fragt Agent Tree nach`),
    money: usd => `${usd} $`,
    brakeWaits: 'wartet auf dich',
    brakeLoop: (name, times) => `${name} ist ${times}-mal hintereinander am selben Aufruf gescheitert. Weiter versuchen?`,
    brakeCost: (name, usd) => `${name} hat ${usd} gekostet und deine Grenze erreicht. Weiterarbeiten?`,
    brakeGoOn: 'Weiter',
    brakeStop: 'Stoppen',
    brakeSaid: text => `Der Nutzer hat dich angehalten und sagt: ${text}`,
    notifyLoop: name => `${name} steckt fest und wartet auf dich`,
    notifyCost: name => `${name} hat die Kostengrenze erreicht`,
    brakeRetry: 'Agent Tree fragt gerade den Nutzer, ob du weiterarbeiten sollst. Wiederhole diesen Aufruf gleich noch einmal.',
    notifyQuiet: (folder, names, minutes) => `${folder}: ${names.length === 1 ? `${names[0]} ist` : `${names.length} Agenten sind`} seit ${minutes} min still`,
    notifyWaits: (folder, reason, minutes) => `${folder} ${reason}, seit ${minutes} min`,
    writeButton: 'Schreiben',
    detailsButton: 'Details',
    readFiles: 'Gelesen',
    changedFiles: 'Geändert',
    alsoChanges: (file, other) => `⚠ ${other} ändert ${file} auch`,
    changedFirst: (file, other) => `Agent Tree: ${other} hat ${file} in diesem Lauf schon geändert. Lies die Datei neu ein und nimm deine Änderung dann vor.`,
    feedback: {
      modelPending: x => `✓ Modell auf ${x} gestellt, gilt ab seinem nächsten Schritt`,
      modelDone: x => `✓ läuft jetzt mit ${x}`,
      effortPending: x => `✓ Denkstufe ${x} gewählt, wirkt ab seiner nächsten Nachricht`,
      effortDone: x => `✓ arbeitet jetzt mit Denkstufe ${x}`,
      mainEffortPending: x => `✓ Denkstufe ${x} gewählt, wirkt ab deiner nächsten Nachricht`,
      writePending: '✎ Nachricht angekommen',
      writeDone: '✎ Nachricht gelesen',
      writeFailed: '✎ Nachricht nicht angekommen',
      stopPending: '■ Agent wird gestoppt',
      stopDone: '■ gestoppt',
    },
    subModel: 'Unteragenten-Modell',
    fastOn: '↯ Fast Mode: an',
    fastOff: '↯ Fast Mode: aus',
    fastUnavailable: 'Agent Tree: /fast ist in dieser Sitzung nicht verfügbar',
    fastUnchanged: 'Agent Tree: Claude Code hat den Fast Mode nicht umgestellt, der Grund steht im Chat',
    starHint: 'Gefällt dir Agent Tree? Ein Stern auf GitHub hilft: https://github.com/MikeGT4/agent-tree',
    starAsk: '★ Bist du zufrieden mit Agent Tree? Dann freue ich mich über einen Stern auf GitHub:',
    starAskOff: 'Nicht mehr zeigen',
    starUrl: 'https://github.com/MikeGT4/agent-tree',
    updateInstalled: version => `Agent Tree ${version} ist installiert und lädt beim nächsten Start`,
    updateFailed: (version, command) => `Agent Tree ${version} ist da, aktualisieren mit: ${command}`,
    look: 'Aussehen',
    lookRow: { style: 'Stil', colors: 'Farben', light: 'Licht' },
    lookOption: {
      style: { line: 'Linie', round: 'Rund', double: 'Doppelt', shadow: 'Schatten', pixel: 'Pixel', braille: 'Braille', hud: 'HUD', ascii: 'ASCII' },
      colors: { original: 'Original', light: 'Hell', retro: 'Retro', mono: 'Mono' },
      light: { standard: 'Standard', white: 'Weiß', gold: 'Gold', cyan: 'Cyan', magenta: 'Magenta' },
    },
    lookReset: 'zurück auf Standard',
    lookParts: 'Teile',
    part: { cache: 'Cache', local: 'Lokal', log: 'Protokoll', limits: 'Limits' },
    lookThemeNote: scheme => `gilt für das ${scheme === 'light' ? 'helle' : 'dunkle'} Farbthema von Claude Code`,
    saveFailed: 'Agent Tree konnte die Einstellung nicht speichern, sie gilt nur bis zum Ende der Sitzung',
    waitingForMessage: 'wartet auf Nachricht',
    lookSet: (row, option) => `Agent Tree · ${row}: ${option}`,
    lookUnknown: (name, row, options) => `Agent Tree: ${name ? `„${name}“ gibt es nicht. ` : ''}${row}: ${options}`,
    commandDescription: 'Agentenbaum der Sitzung als Kästen (an, stop, clear, intro, stil, farben, licht)',
    commandHint: '[an <Kennung> <Text>|stop|clear|intro|stil <name>|farben <name>|licht <name>|aussehen zurück]',
    commandUnknown: arg => `Agent Tree: „${arg}“ gibt es nicht. Möglich: an <Kennung> <Text>, stop, clear, intro, stil <Name>, farben <Name>, licht <Name>, aussehen zurück`,
    lookResetDone: 'Agent Tree · Aussehen zurück auf Standard',
    opened: n => `Agent Tree geöffnet · ${n} ${n === 1 ? 'Agent' : 'Agenten'} bisher · /agent-tree stop schließt`,
    closedText: 'Agent Tree geschlossen',
    cleared: 'Agent Tree geleert',
    notOpened: reason => `Agent Tree: Leiste nicht geöffnet: ${reason}`,
    commandFailed: 'Agent Tree: Befehl gescheitert',
    lines: {
      turn: d => `Runde ${d.turn}: ${d.excerpt}`,
      local: d => `Lokales Modell ${d.model}: ${Number(d.ok) ? `${d.tokens} Tokens in ${fmtDuration(Number(d.ms))}` : 'keine Antwort'} · ${d.ask}`,
      mainDone: d => `Hauptsitzung ${WORDS.de.mainEnd[d.status as AgentTreeStatus] ?? d.status} nach ${fmtDuration(Number(d.durationMs))}`,
      agentStarted: d => `${d.type} gestartet: ${d.description}`,
      workflowStarted: d => `Workflow gestartet: ${d.description}`,
      agentEnded: d =>
        d.status === 'done'
          ? `${d.type} fertig nach ${fmtDuration(Number(d.durationMs))} · ↑ ${fmtAmount(Number(d.tokens))}`
          : `${d.type} ${WORDS.de.status[d.status as AgentTreeStatus] ?? d.status}`,
      workflowDone: d => `Workflow fertig: ${d.size} ${Number(d.size) === 1 ? 'Agent' : 'Agenten'}`,
      resumed: d => `${d.type} fortgesetzt: ${d.description}`,
      adopted: d => `${d.count} ${Number(d.count) === 1 ? 'Agent' : 'Agenten'} aus der Agentenliste übernommen`,
      choice: d => `Modell für ${d.who ? d.who : 'neue Unteragenten'}: ${familyOr(d.family, 'Standard')}`,
      effort: d =>
        `${d.main ? 'Denkstufe der Hauptsitzung' : `Denkstufe für ${d.who ? d.who : 'neue Unteragenten'}`}: ${d.effort ? effortLabel(String(d.effort)) : 'Standard'}`,
      stopRequested: d => `Stopp für ${d.type} angefordert`,
      correction: d => `Korrektur an ${d.type}: ${d.text}`,
      correctionFailed: d => `Korrektur an ${d.type} nicht zugestellt${d.text ? `: ${d.text}` : ''}`,
      correctionResent: d => `Korrektur an ${d.type} nachgeschickt`,
    },
  },
  en: {
    working: 'WORKING',
    idle: 'IDLE',
    main: 'Main session',
    agents: 'Sub-agents',
    phase: { idle: 'idle', planning: 'plans and decides', delegating: 'waits for sub-agents', reviewing: 'reviews and verifies' },
    status: { running: 'running', done: 'done', failed: 'failed', stopped: 'stopped' },
    mainEnd: { running: 'running', done: 'done', failed: 'failed', stopped: 'aborted' },
    running: n => `${n} running`,
    done: 'done',
    effortNone: 'no effort level',
    context: 'Context',
    contextNone: 'context not measured yet',
    round: 'Round',
    noRound: 'no round yet',
    toAgents: 'to sub-agents',
    model: 'Model',
    standard: 'Default',
    noAgents: 'no sub-agents yet',
    back: 'back to main session',
    waiting: 'waits for answers',
    ready: 'idle',
    answers: n => `${n} ${n === 1 ? 'answer' : 'answers'}`,
    tools: 'Tools',
    under: 'under',
    more: (n, r) => (r > 0 ? `+${n} more, ${r} of them running` : `+${n} more finished`),
    earlier: n => `from earlier rounds: ${n} ${n === 1 ? 'agent' : 'agents'}`,
    duration: 'took',
    cache: 'Prompt cache',
    cacheTtl: { '5m': '5 min', '1h': '1 h' },
    cacheNone: 'still empty',
    cacheWarm: n => `warm, ${n} min left`,
    cacheCold: 'expired',
    compactIn: amount => `Auto-compact in ${amount} tokens`,
    compactAt: amount => `auto-compact at ${amount}`,
    compactCooling: (minutes, amount) => `Prompt cache ends in ${minutes} min, context ${amount}`,
    compactNow: 'compact now',
    compactBusy: 'compacting the context …',
    compactDone: (before, after) => before && after ? `Compacted: ${before} → ${after}` : 'Context compacted',
    compactSkipped: reason => `Not compacted${reason ? ` (${reason})` : ''}`,
    peerSince: (folder, time) => `${folder} (since ${time})`,
    cacheHolds: amount => `holds ${amount}`,
    cacheAgain: amount => `rereads ${amount}`,
    cacheWhy: cause => `rebuilt: ${cause}`,
    cacheCause: { model: 'model', effort: 'effort', tools: 'tools', system: 'system', history: 'history', settings: 'option', expired: 'time', server: 'server' },
    waitsFor: { permission: 'waits for your approval', input: 'waits for your answer', dialog: 'waits: dialog open', other: 'waits for you' },
    peerWaitToast: (folder, reason) => `Agent Tree: ${folder} ${reason}`,
    failedCount: n => `${n} failed`,
    usageEffort: 'Effort',
    usageTokens: 'Tokens',
    quiet: time => `quiet for ${time}`,
    localName: 'Local model',
    localSetupLine: 'Set up a local model ▾',
    localNone: 'no local server found (Ollama, LM Studio)',
    localSearching: 'looking for Ollama and LM Studio …',
    localChoose: n => (n === 1 ? '1 model found, choose' : `${n} models found, choose`),
    localSearchAgain: 'search again',
    localGuide: 'Guide',
    localSetup: 'Set it up for me',
    localWorking: 'working …',
    localModes: { off: 'off', ask: 'on request', auto: 'on its own' },
    localModeToast: mode => `Local model: ${mode}`,
    localChosenToast: (model, mode) => `Local model ${model}, ${mode}`,
    localGuideToast: url => `Link copied: ${url}`,
    localSetupPrompt: 'Set up a local language model for Agent Tree on this computer: check whether Ollama is installed and install it the official way for this operating system if not. Then pull a small model for simple tasks, such as qwen2.5:3b, and start the service on 127.0.0.1:11434. Show me every command and ask me before each step.',
    localCalls: n => (n === 1 ? '1 call' : `${n} calls`),
    localFails: n => (n === 1 ? '1 failure' : `${n} failures`),
    localHint: 'Local model off: enter a model in the plugin options (Ollama, LM Studio) and Claude Code hands it simple tasks',
    localOff: 'The local model is not turned on in this session.',
    localNoPrompt: 'The call needs text in the prompt field.',
    localFailed: (url, status, reason) => `The local model at ${url} did not answer${status ? ` (HTTP ${status}${reason ? `: ${reason}` : ''})` : ' (server not reachable)'}. Do the task yourself.`,
    limitRest: time => `full in ~${time} at this pace`,
    minutes: n => `${n} min`,
    hoursMinutes: (h, m) => `${h} h ${m} min`,
    usageSummary: 'Summary',
    usageTotal: 'Total',
    usageAgents: n => (n === 1 ? '1 agent' : `${n} agents`),
    peerHere: 'This terminal',
    peerOthers: 'Other terminals',
    peerNone: 'no other terminal with Agent Tree open',
    peerClashTitle: 'Same file in two terminals',
    peerNotesTitle: 'Markdown changed in other terminals',
    peerTake: 'Check here',
    peerAgents: n => (n === 1 ? '1 agent running' : `${n} agents running`),
    peerDirty: n => (n === 1 ? '1 uncommitted change' : `${n} uncommitted changes`),
    peerAgo: time => `${time} ago`,
    peerClashLine: (name, folder) => `${name} · here and in ${folder}`,
    peerClashToast: (name, folder) => `⚠ ${name} was also changed in the terminal ${folder}`,
    peerNoteToast: (folder, name) => `The terminal ${folder} changed ${name}, see the Terminals tab`,
    peerNotesToast: (folder, count) => `The terminal ${folder} changed ${count} Markdown files, see the Terminals tab`,
    peerNotePrompt: (folder, path) => `In the terminal ${folder}, ${path} was changed. Read the change and check whether it also concerns the Markdown files of this project. Ask me before you write anything.`,
    peerNoteFilled: 'The question is in your prompt, Enter sends it',
    log: 'Session log',
    logEmpty: 'nothing happened yet',
    source: { session: 'session', main: 'main', agent: 'agent', local: 'local' },
    pickerFor: name => `Model for ${name}:`,
    effortFor: 'Effort:',
    mainEffortFor: 'Main session effort:',
    mainEffortHint: ['from your next message ·', "Default = Claude Code's setting ·", 'kept for new sessions'],
    mainModelFor: 'Main session model:',
    mainModelHint: 'Model: like /model, also saved for new sessions',
    mainModelUnavailable: 'Agent Tree: /model is not available in this session',
    effortNextMessage: 'applies once it gets a new message (models with effort only)',
    newAgents: 'new sub-agents',
    help: ['ctrl+x tab: pane', 'box: select', 's: stop', 'e: effort', 'm: model', 'a: look', 'Tab: move'],
    tips: [
      'Tip: in the Log, click › for your prompt or the report',
      'Tip: ctrl+x tab, then Tab and Enter: no mouse needed',
      'Tip: click the main session title to switch its model',
      'Tip: the Reports tab shows each agent’s full answer',
      'Tip: a opens the look: eight styles, four color schemes',
      'Tip: prompt cache: how long your next question stays cheap',
      'Tip: ! on the Terminals tab: another terminal waits for you',
      'Tip: ⚠ on a finished agent? Click it, then Follow up',
      'Tip: m has a cost limit; Agent Tree asks you there',
      'Tip: the ? tab lists every key',
    ],
    tabs: { tree: 'Tree', reports: 'Reports', files: 'Files', log: 'Log', usage: 'Cost', terminals: 'Terminals', help: '?' },
    fullReport: 'full report ›',
    helpKeys: 'Keys',
    helpFast: 'f: fast mode',
    helpCompact: 'c: compact the context, once its line appears',
    helpControl: 'Watching over agents',
    helpControlLines: ['Finished agents show their changed files and the last test run. On ⚠, use Follow up.', 'Agent Tree asks before the same call fails a fourth time, and at the cost limit under m.', 'System notification for every question and after five minutes of waiting or silence, minutes in the options.'],
    helpSize: 'Size',
    helpSizeLines: ['Drag the left edge of the pane with the mouse: wider or narrower.', 'The width is kept for new sessions.'],
    helpGlyphs: 'Signs',
    helpCommands: 'Commands',
    helpGuide: 'Guide',
    quoted: text => `"${text}"`,
    helpVersion: 'Recent, as of',
    helpCodeMode: '"CODE MODE" in the title: the session runs in Code Mode.',
    guideUrl: 'https://github.com/MikeGT4/agent-tree/tree/main/docs',
    filesNone: 'no files yet',
    filesClash: 'Same file',
    logAll: 'all',
    logOrder: 'newest first',
    logEntries: count => (count === 1 ? '1 entry' : `${count} entries`),
    logQuestionSize: count => `… · ${count} characters`,
    logHint: 'Click a row with ›: show your prompt or the report',
    task: 'Task',
    reply: 'Answer',
    loading: 'loading …',
    close: 'close',
    noReply: 'no answer yet',
    noAccess: 'not readable',
    contextShort: 'context',
    cost: usd => `$${usd.toFixed(2)}`,
    decimal: '.',
    percent: p => `${p}%`,
    latest: 'Latest',
    stopping: 'stopping …',
    stopAnswer: n => `Stopped by the user in Agent Tree after ${n} tool ${n === 1 ? 'call' : 'calls'}.`,
    writeWord: 'to',
    writeHint: label => `Agent Tree: type the message to ${label}, Enter sends it`,
    writeSent: label => `Message sent to ${label}`,
    writeFailed: label => `Message to ${label} not delivered`,
    writeUnknown: id => `No agent ${id} in the pane`,
    writeEmpty: label => `Text missing: /agent-tree to <id> <text> sends it to ${label}`,
    writeNoPrompt: 'Agent Tree: the prompt is busy, a dialog is open',
    savedChoice: label => `Agent Tree: saved sub-agent choice: ${label} (m in the pane changes it)`,
    savedMainEffort: label => `Agent Tree: saved main session effort: ${label} (e in the pane changes it)`,
    limitKind: kind => (kind === 'five_hour' ? '5h' : kind === 'seven_day' ? 'week' : kind === 'spend_limit' ? 'spend' : kind),
    limitReset: time => `resets ${time}`,
    locale: 'en-US',
    introModel: model => `model ${model}`,
    introSubAgents: choice => `sub-agents ${choice}`,
    introLimits: limits => `limits ${limits}`,
    introPlaying: 'Intro playing',
    introSkip: 'skip',
    holidayGreeting: (holiday, year) =>
      ({
        christmas: 'Merry Christmas!',
        newyear: `Happy New Year ${year}!`,
        halloween: 'Happy Halloween!',
        easter: 'Happy Easter!',
        advent1: 'Happy first Sunday of Advent!',
        advent2: 'Happy second Sunday of Advent!',
        advent3: 'Happy third Sunday of Advent!',
        advent4: 'Happy fourth Sunday of Advent!',
        nicholas: 'Happy St. Nicholas Day!',
        carnival: 'Happy Carnival!',
        valentine: "Happy Valentine's Day!",
      })[holiday],
    noticeUpdated: 'was updated',
    noticeContinue: 'OK',
    correctionFrame: (text, tool) =>
      `Message from the user via Agent Tree: ${text}\n\nIt applies to your task from now on. Take it into account in your remaining work and in your report via ${tool}.`,
    correctionFrameCode: text =>
      `Message from the user via Agent Tree: ${text}\n\nIt applies to your task from now on. Take it into account in your remaining work and in your final report.`,
    codeModeTag: 'CODE MODE',
    mainNote: (agent, text) =>
      `The user wrote to the sub-agent ${agent} via Agent Tree: "${text}". Its result may differ from the task for that reason.`,
    mainNoteLost: agent => `Note: the user's message to ${agent} did not arrive; its result does not reflect it.`,
    correctionWaiting: tool => `Before you finish: the user sent you a new message. If you do not see it yet, it is delivered to you now. Act on it, then call ${tool} again with a report that reflects it.`,
    correctionFailedStatus: 'Agent Tree: correction not delivered',
    correctionLabel: 'Correction',
    correction: { sent: 'sent', read: 'read', failed: 'not delivered' },
    toolWords: { SubagentHandback: 'answer handed back', REPL: 'runs code' },
    activity: {
      read: x => `reads ${x}`,
      change: x => `edits ${x}`,
      search: x => `searches ${x}`,
      searchCode: 'searches the code',
      run: x => `runs ${x}`,
      web: x => `browses ${x}`,
      webSearch: 'searches the web',
      agent: 'starts an agent',
    },
    actionHint: 'Click a box: stop, write, model, effort',
    actionHintRow: 'Click a row: stop, write, model, effort',
    stopButton: 'Stop',
    proofFiles: n => `${n} ${n === 1 ? 'file' : 'files'}`,
    proofLine: (files, isTested) => (files === 0 ? 'no file changed' : `${files} ${files === 1 ? 'file' : 'files'} changed${isTested ? ', tests green' : ', no test run since'}`),
    proofTests: 'tests',
    proofShell: 'shell',
    proofShellLine: 'changed through the shell, tests green',
    notifyNone: 'Agent Tree: your terminal shows no system notifications. Set “Local notifications” to terminal_bell in /config to hear one.',
    proofShort: { empty: 'nothing changed', red: 'tests failed', missing: 'file missing', cut: 'cut off' },
    proofWarn: {
      empty: () => 'reports a change but changed no file',
      red: () => 'the last test run failed',
      missing: names => `not on disk: ${names}`,
      cut: () => 'the report was cut off',
    },
    nudgeButton: 'Follow up',
    nudge: {
      empty: () => 'You reported a change, but no file was changed in this run. Check it: if the change is part of your task and missing, make it now. Otherwise correct your report.',
      red: () => 'Your last test run failed. Fix the cause and run the tests again, or say plainly what is still open.',
      missing: names => `You reported these files as written, but they are not on disk: ${names}. Check and write them again.`,
      cut: () => 'Your report was cut off. Summarize the result briefly.',
    },
    costLimitFor: 'Cost limit per agent:',
    costLimitOff: 'off',
    costLimitSaid: usd => (usd === undefined ? 'Agent Tree: no cost limit per agent' : `Agent Tree: asks you from $${usd} per agent`),
    money: usd => `$${usd}`,
    brakeWaits: 'waits for you',
    brakeLoop: (name, times) => `${name} failed at the same call ${times} times in a row. Keep trying?`,
    brakeCost: (name, usd) => `${name} cost ${usd} and reached your limit. Keep going?`,
    brakeGoOn: 'Keep going',
    brakeStop: 'Stop',
    brakeSaid: text => `The user paused you and says: ${text}`,
    notifyLoop: name => `${name} is stuck and waits for you`,
    notifyCost: name => `${name} reached the cost limit`,
    brakeRetry: 'Agent Tree is asking the user whether you should go on. Repeat this call in a moment.',
    notifyQuiet: (folder, names, minutes) => `${folder}: ${names.length === 1 ? `${names[0]} has` : `${names.length} agents have`} been quiet for ${minutes} min`,
    notifyWaits: (folder, reason, minutes) => `${folder} ${reason}, for ${minutes} min`,
    writeButton: 'Write',
    detailsButton: 'Details',
    readFiles: 'Read',
    changedFiles: 'Changed',
    alsoChanges: (file, other) => `⚠ ${other} edits ${file} too`,
    changedFirst: (file, other) => `Agent Tree: ${other} already changed ${file} during this run. Read the file again, then make your change.`,
    feedback: {
      modelPending: x => `✓ Model set to ${x}, applies from its next step`,
      modelDone: x => `✓ now running on ${x}`,
      effortPending: x => `✓ Effort ${x} chosen, applies from its next message`,
      effortDone: x => `✓ now working at effort ${x}`,
      mainEffortPending: x => `✓ Effort ${x} chosen, applies from your next message`,
      writePending: '✎ Message delivered',
      writeDone: '✎ Message read',
      writeFailed: '✎ Message not delivered',
      stopPending: '■ Stopping agent',
      stopDone: '■ Stopped',
    },
    subModel: 'Sub-agent model',
    fastOn: '↯ Fast mode: on',
    fastOff: '↯ Fast mode: off',
    fastUnavailable: 'Agent Tree: /fast is not available in this session',
    fastUnchanged: 'Agent Tree: Claude Code did not switch fast mode, the transcript says why',
    starHint: 'Like Agent Tree? A star on GitHub helps: https://github.com/MikeGT4/agent-tree',
    starAsk: '★ Happy with Agent Tree? A star on GitHub would make my day:',
    starAskOff: 'Do not show again',
    starUrl: 'https://github.com/MikeGT4/agent-tree',
    updateInstalled: version => `Agent Tree ${version} is installed and loads at the next start`,
    updateFailed: (version, command) => `Agent Tree ${version} is out, update with: ${command}`,
    look: 'Look',
    lookRow: { style: 'Style', colors: 'Colors', light: 'Glow' },
    lookOption: {
      style: { line: 'Line', round: 'Round', double: 'Double', shadow: 'Shadow', pixel: 'Pixel', braille: 'Braille', hud: 'HUD', ascii: 'ASCII' },
      colors: { original: 'Original', light: 'Light', retro: 'Retro', mono: 'Mono' },
      light: { standard: 'Default', white: 'White', gold: 'Gold', cyan: 'Cyan', magenta: 'Magenta' },
    },
    lookReset: 'Reset',
    lookParts: 'Parts',
    part: { cache: 'Cache', local: 'Local', log: 'Log', limits: 'Limits' },
    lookThemeNote: scheme => `applies to Claude Code's ${scheme === 'light' ? 'light' : 'dark'} theme`,
    saveFailed: 'Agent Tree could not save the setting, it holds until the session ends',
    waitingForMessage: 'waits for a message',
    lookSet: (row, option) => `Agent Tree · ${row}: ${option}`,
    lookUnknown: (name, row, options) => `Agent Tree: ${name ? `"${name}" is not a choice. ` : ''}${row}: ${options}`,
    commandDescription: "The session's agent tree as boxes (to, stop, clear, intro, style, colors, glow)",
    commandHint: '[to <id> <text>|stop|clear|intro|style <name>|colors <name>|glow <name>|look reset]',
    commandUnknown: arg => `Agent Tree: "${arg}" is not a command. Try: to <id> <text>, stop, clear, intro, style <name>, colors <name>, glow <name>, look reset`,
    lookResetDone: 'Agent Tree · look back to default',
    opened: n => `Agent Tree opened · ${n} ${n === 1 ? 'agent' : 'agents'} so far · /agent-tree stop closes`,
    closedText: 'Agent Tree closed',
    cleared: 'Agent Tree cleared',
    notOpened: reason => `Agent Tree: pane not opened: ${reason}`,
    commandFailed: 'Agent Tree: command failed',
    lines: {
      local: d => `Local model ${d.model}: ${Number(d.ok) ? `${d.tokens} tokens in ${fmtDuration(Number(d.ms))}` : 'no answer'} · ${d.ask}`,
      turn: d => `Round ${d.turn}: ${d.excerpt}`,
      mainDone: d => `Main session ${WORDS.en.mainEnd[d.status as AgentTreeStatus] ?? d.status} after ${fmtDuration(Number(d.durationMs))}`,
      agentStarted: d => `${d.type} started: ${d.description}`,
      workflowStarted: d => `Workflow started: ${d.description}`,
      agentEnded: d =>
        d.status === 'done'
          ? `${d.type} done after ${fmtDuration(Number(d.durationMs))} · ↑ ${fmtAmount(Number(d.tokens), '.')}`
          : `${d.type} ${WORDS.en.status[d.status as AgentTreeStatus] ?? d.status}`,
      workflowDone: d => `Workflow done: ${d.size} ${Number(d.size) === 1 ? 'agent' : 'agents'}`,
      resumed: d => `${d.type} resumed: ${d.description}`,
      adopted: d => `${d.count} ${Number(d.count) === 1 ? 'agent' : 'agents'} taken over from the agent list`,
      choice: d => `Model for ${d.who ? d.who : 'new sub-agents'}: ${familyOr(d.family, 'Default')}`,
      effort: d =>
        `${d.main ? 'Main session effort' : `Effort for ${d.who ? d.who : 'new sub-agents'}`}: ${d.effort ? effortLabel(String(d.effort)) : 'Default'}`,
      stopRequested: d => `Stop requested for ${d.type}`,
      correction: d => `Correction to ${d.type}: ${d.text}`,
      correctionFailed: d => `Correction to ${d.type} not delivered${d.text ? `: ${d.text}` : ''}`,
      correctionResent: d => `Correction to ${d.type} sent again`,
    },
  },
}

const LOOK_WORDS = new Map<string, LookRow>([
  ['stil', 'style'],
  ['style', 'style'],
  ['farben', 'colors'],
  ['farbe', 'colors'],
  ['colors', 'colors'],
  ['colours', 'colors'],
  ['licht', 'light'],
  ['light', 'light'],
  ['glow', 'light'],
])

const fold = (text: string) => text.toLowerCase().replaceAll('ß', 'ss')

export function lookOptionLabel(w: Words, row: LookRow, id: string): string {
  return (w.lookOption[row] as Record<string, string>)[id] ?? id
}

export function lookChoice(word: string, name: string): { row: LookRow; id?: string } | undefined {
  const row = LOOK_WORDS.get(word.toLowerCase())
  if (!row) return undefined
  const wanted = fold(name)
  if (wanted === 'standard' || wanted === 'default') return { row, id: DEFAULT_LOOK[row] }
  const id = (LOOK_OPTIONS[row] as readonly string[]).find(option =>
    [option, lookOptionLabel(WORDS.de, row, option), lookOptionLabel(WORDS.en, row, option)].some(label => fold(label) === wanted),
  )
  return id ? { row, id } : { row }
}

export function helpItems(w: Words, fast: boolean): readonly string[] {
  return fast ? [...w.help.slice(0, -1), w.helpFast, ...w.help.slice(-1)] : w.help
}

export function wordsFor(lang: string | undefined): Words {
  return lang === 'en' ? WORDS.en : WORDS.de
}

export function logLine(entry: AgentTreeLogEntry, lang: Lang = 'de'): string {
  const lines = wordsFor(lang).lines as Record<string, (d: Record<string, string | number>) => string>
  const render = entry.kind ? lines[entry.kind] : undefined
  if (render) return render(entry.data ?? {})
  return entry.text ?? ''
}

export function resolveLang(configured: unknown, sessionLanguage: unknown): Lang {
  if (configured === 'de' || configured === 'en') return configured
  return typeof sessionLanguage === 'string' && /^\s*(de|german|deutsch)/i.test(sessionLanguage) ? 'de' : 'en'
}

export function toolText(label: string | undefined, lang: Lang = 'de'): string | undefined {
  if (label === undefined) return undefined
  return wordsFor(lang).toolWords[label] ?? label
}

export function activityText(label: string | undefined, lang: Lang = 'de'): string | undefined {
  if (label === undefined) return undefined
  const space = label.indexOf(' ')
  const tool = space < 0 ? label : label.slice(0, space)
  const detail = space < 0 ? '' : label.slice(space + 1)
  const words = wordsFor(lang).activity
  const kind = toolKind(tool)
  if (kind === 'read' && detail) return words.read(detail)
  if (kind === 'change' && detail) return words.change(detail)
  if (kind === 'search') return detail ? words.search(detail) : words.searchCode
  if (kind === 'run' && detail) return detail.includes(' ') ? detail : words.run(detail)
  if (kind === 'web') return detail ? words.web(detail) : words.webSearch
  if (kind === 'agent') return words.agent
  return toolText(label, lang)
}
