// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import { isNewer } from './update.ts'
import type { Lang } from './words.ts'

export const VERSION = '1.0.0'
export const SEEN_VERSION_KEY = 'seenVersion'
export const NOTICE_LINES = 3

export const NEWS: Readonly<Record<string, Readonly<Record<Lang, readonly string[]>>>> = {
  '0.7.7': {
    de: ['Läuft im Code Mode von Claude Code', 'Stopp und Schreiben auch im Code Mode'],
    en: ["Works in Claude Code's Code Mode", 'Stop and write work in Code Mode too'],
  },
  '0.7.8': {
    de: ['Zeigt nach einem Update, was neu ist'],
    en: ['Shows what is new after an update'],
  },
  '0.7.9': {
    de: ['Nachrichten an Agenten: ein Weg in jeder Sitzung'],
    en: ['Messages to agents: one path in every session'],
  },
  '0.7.10': {
    de: ['Späte Nachricht an einen Agenten: kein doppelter Lauf mehr'],
    en: ['Late message to an agent: no second run any more'],
  },
  '0.7.11': {
    de: ['Verlauf: Klick zeigt deine Frage oder den Bericht', 'Filter als Leiste, bleibt gespeichert', 'Farben für Zeichen und Verbrauch'],
    en: ['History: a click shows your prompt or the report', 'Filters as a bar, choice is kept', 'Colors for status marks and usage'],
  },
  '0.7.12': {
    de: ['Unten in der Leiste: ein Tipp je Sitzung', 'Die Option „Tips“ schaltet ihn ab'],
    en: ['A tip per session at the bottom of the pane', 'The Tips option turns it off'],
  },
  '0.7.13': {
    de: ['Gleiche Datei: Warnung, bevor der zweite Agent schreibt'],
    en: ['Same file: warns before the second agent writes'],
  },
  '0.7.14': {
    de: ['Verschiedene kleine Code-Änderungen'],
    en: ['Various small code changes'],
  },
  '0.7.15': {
    de: ['Links in der Hilfe mit Strg+Klick öffnen'],
    en: ['Open the links in Help with Ctrl+click'],
  },
  '0.7.16': {
    de: ['Scrollbalken rechts, wenn mehr Inhalt da ist als ins Fenster passt'],
    en: ['A scroll bar on the right when there is more than fits'],
  },
  '0.7.17': {
    de: ['Reiter Kosten mit Denkstufe, Tokens und Kosten je Agent, kürzere Reiternamen'],
    en: ['Cost tab with effort, tokens and cost per agent, shorter tab names'],
  },
  '0.7.18': {
    de: ['Reiter Fenster zeigt deine anderen Terminals', 'Hinweis, wenn ein Agent still wird', 'Limits sagen, wann sie bei diesem Tempo voll sind'],
    en: ['Terminals tab shows your other terminals', 'A hint when an agent goes quiet', 'Limits tell when they fill up at this pace'],
  },
  '0.7.19': {
    de: ['Wahlweise ein lokales Modell für einfache Aufgaben (Ollama, LM Studio)'],
    en: ['Optional local model for simple tasks (Ollama, LM Studio)'],
  },
  '0.7.20': {
    de: ['Modelle mit 1M Kontext zur Wahl', 'Teile der Leiste ein- und ausblenden', 'Diese Karte bleibt, bis du OK drückst'],
    en: ['Models with 1M context to choose from', 'Show or hide parts of the pane', 'This card stays until you press OK'],
  },
  '0.7.21': {
    de: ['Festliches Start-Intro an Weihnachten, Neujahr, Halloween und Ostern'],
    en: ['A festive start intro at Christmas, New Year, Halloween and Easter'],
  },
  '0.7.24': {
    de: ['Festliche Intros auch im Advent, an Nikolaus, Fastnacht und Valentinstag'],
    en: ['Festive intros in Advent and on St. Nicholas, Carnival and Valentine’s Day'],
  },
  '0.7.25': {
    de: ['Festliches Intro jetzt auch in niedrigen Fenstern, mit Gruß'],
    en: ['Festive intro now shows in short windows too, with its greeting'],
  },
  '0.7.26': {
    de: ['Eigenes Festtags-Logo für jedes Fest, der Gruß steht im Rahmen'],
    en: ['Every holiday gets its own festive logo and a framed greeting'],
  },
  '0.7.27': {
    de: ['Das Festtags-Intro bleibt länger stehen'],
    en: ['The festive intro stays on screen longer'],
  },
  '0.7.28': {
    de: ['Das Festtags-Bild bleibt noch zwei Sekunden länger stehen'],
    en: ['The festive picture stays two more seconds'],
  },
  '0.8.0': {
    de: ['Prompt-Cache und Auto-Compact im Blick, c verdichtet sofort', 'Berater-Knopf weg: Claude Code schaltet den Berater am 5.1.2027 ab', 'Fenster mit ! wartet auf dich; neue Stile Rund, Doppelt, Schatten'],
    en: ['Prompt cache and auto-compact in view, c compacts right away', 'Advisor button gone: Claude Code turns it off on January 5, 2027', 'A ! marks a waiting terminal; new styles Round, Double, Shadow'],
  },
  '0.8.1': {
    de: ['Diese Karte bleibt jetzt bis OK, auch wenn du im Festtags-Intro tippst', 'Seit 0.8.0: Prompt-Cache und Auto-Compact im Blick, c verdichtet sofort', 'Seit 0.8.0: Berater-Knopf weg, Claude Code schaltet ihn am 5.1.2027 ab'],
    en: ['This card now waits for OK, even if you type during a festive intro', 'Since 0.8.0: prompt cache and auto-compact in view, c compacts right away', 'Since 0.8.0: advisor button gone, Claude Code turns it off January 5, 2027'],
  },
  '0.8.2': {
    de: ['README und Datenschutz nennen jetzt alles, was Agent Tree abfragt und startet'],
    en: ['README and privacy page now list everything Agent Tree contacts and runs'],
  },
  '0.9.0': {
    de: ['Fertige Agenten zeigen Dateien und Tests, bei ⚠ hilft „Nachhaken“', 'Steckt ein Agent fest, fragt Agent Tree dich', 'Kostengrenze je Agent unter m'],
    en: ['Finished agents show files and tests; on ⚠, press Follow up', 'A stuck agent makes Agent Tree ask you', 'Cost limit per agent under m'],
  },
  '1.0.0': {
    de: ['Fertige Agenten belegen ihre Arbeit, bei ⚠ hilft „Nachhaken“', 'Steckt ein Agent fest, fragt Agent Tree dich', 'Kostengrenze je Agent unter m'],
    en: ['Finished agents prove their work; on ⚠, press Follow up', 'A stuck agent makes Agent Tree ask you', 'Cost limit per agent under m'],
  },
}

export type UpdateNotice = { from?: string; to: string; lines: string[] }

export function newsBetween(from: string | undefined, to: string, lang: Lang): string[] {
  return Object.keys(NEWS)
    .filter(version => (from === undefined || isNewer(version, from)) && !isNewer(version, to))
    .sort((a, b) => (isNewer(a, b) ? -1 : isNewer(b, a) ? 1 : 0))
    .flatMap(version => NEWS[version]?.[lang] ?? [])
    .slice(0, NOTICE_LINES)
}

export function noticeFor(seen: unknown, current: string, earlierUser: boolean, lang: Lang): UpdateNotice | undefined {
  const before = typeof seen === 'string' && /^\d+(\.\d+)*$/.test(seen) ? seen : undefined
  if (before !== undefined) return isNewer(current, before) ? { from: before, to: current, lines: newsBetween(before, current, lang) } : undefined
  return earlierUser ? { to: current, lines: newsBetween(undefined, current, lang) } : undefined
}
