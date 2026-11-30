import type { Language } from '../game/types';

export interface GuideCard {
  heading: string;
  body: string;
}

export interface GuideSection {
  heading: string;
  paragraphs?: string[];
  cards?: GuideCard[];
  bullets?: string[];
  note?: string;
}

export interface UIStrings {
  title: string;
  subtitle: string;
  startGame: string;
  guide: string;
  guideTitle: string;
  guideSections: GuideSection[];
  settings: string;
  skipTraining: string;
  languageLabel: string;
  english: string;
  german: string;
  controlsSummary: string;
  startingPosition: string;
  pressXToStart: string;
  waitSeconds: (sec: number) => string;
  readyWaiting: (sec: number) => string;
  startAction: string;
  confirmAction: string;
  sprintAction: string;
  skipAudio: string;
  listeningExplanation: string;
  pointsPrefix: string;
  scorePrefix: string;
  practiceRound: string;
  roundProgress: (current: number, total: number) => string;
  alloQuestion: (animalWithArticle: string) => string;
  egoQuestion: (animalWithArticle: string) => string;
  north: string;
  south: string;
  east: string;
  west: string;
  ahead: string;
  behind: string;
  right: string;
  left: string;
  close: string;
  farLine1: string;
  farLine2: string;
  roundAxis: string;
  pointsAxis: string;
  pressXToContinue: string;
  continueAction: string;
  completedTitle: string;
  completedBody: (score: number) => string;
  completedThanks: string;
  alloAvgLabel: string;
  egoAvgLabel: string;
  playAgain: string;
  mainMenu: string;
  pauseTitle: string;
  resumeGame: string;
  quitToMenu: string;
  settingsTitle: string;
  settingTrials: string;
  settingScoreFreq: string;
  settingScoreFreqOff: string;
  settingStartLock: string;
  settingStartLockHint: string;
  settingAdaptive: string;
  settingAdaptiveHint: string;
  settingRetrievalMode: string;
  modeBoth: string;
  modeAllocentric: string;
  modeEgocentric: string;
  settingAudio: string;
  settingAmbient: string;
  settingVolume: string;
  resetDefaults: string;
  done: string;
  feedbackPoints: (pts: number) => string;
  sharedBanner: (seed: string, rounds: number) => string;
  clearShared: string;
  settingSeed: string;
  settingSeedPlaceholder: string;
  settingSeedHint: string;
  copyShareLink: string;
  linkCopied: string;
  sessionSeedLabel: (seed: string) => string;
  replaySameSeed: string;
  newRandomSession: string;
  licenseFooterPrefix: string;
  sourceCodeLink: string;
}

const ENG: UIStrings = {
  title: 'Garden Game',
  subtitle: 'Practice allocentric and egocentric spatial memory in a 3D virtual garden.',
  startGame: 'Start',
  guide: 'Guide: Allocentric vs. Egocentric',
  guideTitle: 'Allocentric & Egocentric Processing',
  guideSections: [
    {
      heading: 'Two ways to organize space',
      paragraphs: [
        'Before any higher-level concept enters the picture, allocentric and egocentric describe two basic perceptual ways spatial relations are organized.',
      ],
      cards: [
        {
          heading: 'Egocentric (body-indexed)',
          body: 'Indexes locations to your own body and heading: ahead of me, behind me, to my left, to my right, close or far from where I stand.',
        },
        {
          heading: 'Allocentric (environment-indexed)',
          body: 'Preserves relations among landmarks independently of where you stand—what stays invariant when your bodily position or facing direction changes.',
        },
      ],
      note: 'Neither term is a moral label (egocentric does not mean selfish; allocentric does not mean enlightened), and the split is not "subjective vs. objective." Both are relational frames; the difference is what the relations are anchored to.',
    },
    {
      heading: 'How this game trains both frames',
      bullets: [
        '3D Garden (Encoding): You start at a new position and heading each round, then ride to two animals—one stable (stays near the same spot in the garden across rounds) and one unstable (moves each round).',
        'Egocentric Recall (Polar Map): Place each animal relative to your starting position and facing direction.',
        'Allocentric Recall (Overhead Map): Place each animal within the garden boundaries (black north fence at the top), independent of where you started.',
      ],
      note: '"Bird\'s-eye view" is a helpful metaphor, though allocentric organization does not require literally seeing from above—it is the information that survives a change in viewpoint.',
    },
    {
      heading: 'Strengths, limits, and coordination',
      paragraphs: [
        'Neither frame is inherently better; each has different failure modes. Egocentric orientation is immediate and ready for movement, yet vulnerable when your heading drifts or becomes disoriented—much like a pilot whose inner ear is misled and must read instruments instead. An allocentric map preserves fixed environmental relations across viewpoints, while leaving out what is directly in front of you right now.',
        'Effective navigation comes from coordinating and translating between both frames, not replacing one with the other. Beyond physical navigation, humans also run mental simulations in both modes—organizing personal perspective around one\'s own vantage point and manipulating abstract maps or relations independently of it.',
      ],
    },
    {
      heading: 'What to notice while playing',
      bullets: [
        'Ask what information survives when your starting position and heading change—that invariance is the allocentric frame.',
        'Notice when you translate between frames, turning "to my right" into "east of the black fence" or back.',
        'Compare how stable animals (fixed in the environment) and unstable animals (new each round) recruit each frame differently.',
      ],
    },
  ],
  settings: 'Settings',
  skipTraining: 'Skip training',
  languageLabel: 'Language',
  english: 'English',
  german: 'Deutsch',
  controlsSummary: 'Desktop: Arrow keys / WASD to move, Y or Shift to move faster, X / Space / Mouse to confirm, Esc to pause. Mobile: Touch joystick and tap map.',
  startingPosition: 'Starting position',
  pressXToStart: 'Press X to start',
  waitSeconds: (sec) => `Memorize your starting position (${sec}s)`,
  readyWaiting: (sec) => `Ready — starting in ${sec}s`,
  startAction: 'Start (X)',
  confirmAction: 'Confirm (X)',
  sprintAction: 'Fast',
  skipAudio: 'Skip audio',
  listeningExplanation: 'Playing instructions…',
  pointsPrefix: 'Points',
  scorePrefix: 'Score',
  practiceRound: 'Practice',
  roundProgress: (current, total) => `Round ${current} / ${total}`,
  alloQuestion: (animal) => `Where was <u>${animal}</u> in the environment?`,
  egoQuestion: (animal) => `Where was <u>${animal}</u> relative to your starting position?`,
  north: 'North',
  south: 'South',
  east: 'East',
  west: 'West',
  ahead: 'Ahead of me',
  behind: 'Behind me',
  right: 'To my right',
  left: 'To my left',
  close: 'Close',
  farLine1: 'Far',
  farLine2: '(Side length of a fence)',
  roundAxis: 'Round',
  pointsAxis: 'Points',
  pressXToContinue: '(Press X to continue)',
  continueAction: 'Continue',
  completedTitle: 'Congratulations, you have completed all rounds!',
  completedBody: (score) => `You achieved a total score of ${score} points.`,
  completedThanks: 'Thank you very much for playing!',
  alloAvgLabel: 'Allocentric avg',
  egoAvgLabel: 'Egocentric avg',
  playAgain: 'Play Again',
  mainMenu: 'Main Menu',
  pauseTitle: 'Paused',
  resumeGame: 'Continue',
  quitToMenu: 'Main Menu',
  settingsTitle: 'Settings',
  settingTrials: 'Number of rounds',
  settingScoreFreq: 'Score screen every N rounds',
  settingScoreFreqOff: 'End only',
  settingStartLock: '3-second start position hold',
  settingStartLockHint: 'Original task requires holding still for 3 seconds at the start of each round.',
  settingAdaptive: 'Adaptive score adjustment',
  settingAdaptiveHint: 'Optional lab algorithm adjusts point strictness toward 7–8 points per recall. Off by default for raw accuracy points.',
  settingRetrievalMode: 'Recall modes',
  modeBoth: 'Both (Allocentric + Egocentric)',
  modeAllocentric: 'Allocentric only',
  modeEgocentric: 'Egocentric only',
  settingAudio: 'Sound & voice narration',
  settingAmbient: 'Garden ambient audio',
  settingVolume: 'Volume',
  resetDefaults: 'Reset defaults',
  done: 'Done',
  feedbackPoints: (pts) => `+${pts}`,
  sharedBanner: (seed, rounds) => `Shared session · Seed ${seed} · ${rounds} rounds`,
  clearShared: 'Clear',
  settingSeed: 'Session seed (optional)',
  settingSeedPlaceholder: 'Random each game',
  settingSeedHint: 'Enter a seed or copy a link so two players run the exact same trial sequence.',
  copyShareLink: 'Copy link',
  linkCopied: 'Copied',
  sessionSeedLabel: (seed) => `Session seed: ${seed}`,
  replaySameSeed: 'Replay same seed',
  newRandomSession: 'New random',
  licenseFooterPrefix: 'Adapted from Bonn Spatial Memory Lab Garden Game · GPL-3.0 · ',
  sourceCodeLink: 'Source & License',
};

const GER: UIStrings = {
  title: 'Garden Game',
  subtitle: 'Üben Sie allozentrisches und egozentrisches Raumgedächtnis in einem virtuellen 3D-Garten.',
  startGame: 'Start',
  guide: 'Leitfaden: Allozentrisch vs. Egozentrisch',
  guideTitle: 'Allozentrische & egozentrische Verarbeitung',
  guideSections: [
    {
      heading: 'Zwei Arten, Raum zu organisieren',
      paragraphs: [
        'Allozentrisch und egozentrisch beschreiben zunächst zwei grundlegende Wahrnehmungsformen, wie räumliche Beziehungen geordnet werden.',
      ],
      cards: [
        {
          heading: 'Egozentrisch (körperbezogen)',
          body: 'Verankert Positionen an Ihrem eigenen Körper und Ihrer Blickrichtung: vor mir, hinter mir, links oder rechts von mir, nah oder fern von meinem Standort.',
        },
        {
          heading: 'Allozentrisch (umgebungsbezogen)',
          body: 'Bewahrt Beziehungen zwischen Orientierungspunkten unabhängig von Ihrer eigenen Position – also das, was gleich bleibt, wenn Sie sich bewegen oder drehen.',
        },
      ],
      note: 'Keiner der Begriffe ist moralisch gemeint (egozentrisch heißt nicht egoistisch, allozentrisch nicht erleuchtet), und es geht nicht um „subjektiv vs. objektiv“. Beides sind Bezugssysteme – der Unterschied liegt darin, woran die Beziehungen verankert sind.',
    },
    {
      heading: 'Wie das Spiel beide Systeme trainiert',
      bullets: [
        '3D-Garten (Einprägen): Sie starten in jeder Runde an einer neuen Position und Blickrichtung und fahren zu zwei Tieren – einem stabilen (bleibt über Runden nahe demselben Ort) und einem instabilen (wechselt jede Runde den Ort).',
        'Egozentrischer Abruf (Polarkarte): Markieren Sie jedes Tier relativ zu Ihrer Startposition und ursprünglichen Blickrichtung.',
        'Allozentrischer Abruf (Übersichtskarte): Markieren Sie jedes Tier im festen Gartenrahmen (schwarzer Nordzaun oben), unabhängig davon, wo Sie gestartet sind.',
      ],
      note: 'Die „Vogelperspektive“ ist eine hilfreiche Metapher, aber allozentrische Organisation erfordert kein buchstäbliches Sehen von oben – entscheidend ist, was bei einem Perspektivwechsel unverändert bleibt.',
    },
    {
      heading: 'Stärken, Grenzen und Zusammenspiel',
      paragraphs: [
        'Keines der beiden Systeme ist dem anderen grundsätzlich überlegen; beide haben unterschiedliche Fehlerquellen. Egozentrische Orientierung ist unmittelbar handlungsbereit, wird aber anfällig bei Drehungen oder Desorientierung – ähnlich wie bei Pilotinnen und Piloten, die sich auf Instrumente verlassen müssen, wenn der Gleichgewichtssinn täuscht. Eine allozentrische Karte bewahrt stabile Umgebungsbeziehungen, lässt aber aus, was gerade direkt vor Ihnen liegt.',
        'Gute Orientierung entsteht durch das Zusammenspiel und Übersetzen zwischen beiden Rahmen, nicht durch das Ersetzen eines Systems. Über räumliche Navigation hinaus nutzt das menschliche Denken beide Modi auch in gedanklicher Simulation – sowohl aus der eigenen Perspektive als auch auf einer abstrakten, standortunabhängigen Karte von Beziehungen.',
      ],
    },
    {
      heading: 'Worauf Sie beim Spielen achten können',
      bullets: [
        'Achten Sie darauf, welche Information erhalten bleibt, wenn sich Ihre Startposition und Blickrichtung ändern – genau diese Invarianz bildet den allozentrischen Rahmen.',
        'Beobachten Sie den Wechsel zwischen den Rahmen: wie aus „rechts von mir“ ein „östlich des schwarzen Zauns“ wird und umgekehrt.',
        'Vergleichen Sie, wie stabile Tiere (fester Ort in der Umgebung) und instabile Tiere (jede Runde neu) beide Systeme unterschiedlich ansprechen.',
      ],
    },
  ],
  settings: 'Einstellungen',
  skipTraining: 'Übung überspringen',
  languageLabel: 'Sprache',
  english: 'English',
  german: 'Deutsch',
  controlsSummary: 'Desktop: Pfeiltasten / WASD zum Bewegen, Y oder Shift für schnelleres Bewegen, X / Leertaste / Maus zum Bestätigen, Esc für Pause. Mobil: Touch-Joystick und Karte antippen.',
  startingPosition: 'Startposition',
  pressXToStart: 'Zum Starten X drücken',
  waitSeconds: (sec) => `Startposition einprägen (${sec}s)`,
  readyWaiting: (sec) => `Bereit — Start in ${sec}s`,
  startAction: 'Start (X)',
  confirmAction: 'Bestätigen (X)',
  sprintAction: 'Schnell',
  skipAudio: 'Audio überspringen',
  listeningExplanation: 'Anleitung wird abgespielt…',
  pointsPrefix: 'Punkte',
  scorePrefix: 'Punktestand',
  practiceRound: 'Übung',
  roundProgress: (current, total) => `Runde ${current} / ${total}`,
  alloQuestion: (animal) => `Wo war <u>${animal}</u> in der Umgebung?`,
  egoQuestion: (animal) => `Wo war <u>${animal}</u> relativ zu Ihrer Startposition?`,
  north: 'Nord',
  south: 'Süd',
  east: 'Ost',
  west: 'West',
  ahead: 'Vor mir',
  behind: 'Hinter mir',
  right: 'Rechts von mir',
  left: 'Links von mir',
  close: 'Nah',
  farLine1: 'Fern',
  farLine2: '(Seitenlänge eines Zauns)',
  roundAxis: 'Runde',
  pointsAxis: 'Punkte',
  pressXToContinue: '(Zum Fortfahren X drücken)',
  continueAction: 'Weiter',
  completedTitle: 'Herzlichen Glückwunsch, Sie haben alle Runden absolviert!',
  completedBody: (score) => `Sie haben insgesamt ${score} Punkte erreicht.`,
  completedThanks: 'Vielen Dank fürs Spielen!',
  alloAvgLabel: 'Allozentrisch Ø',
  egoAvgLabel: 'Egozentrisch Ø',
  playAgain: 'Nochmal spielen',
  mainMenu: 'Hauptmenü',
  pauseTitle: 'Pausiert',
  resumeGame: 'Fortfahren',
  quitToMenu: 'Hauptmenü',
  settingsTitle: 'Einstellungen',
  settingTrials: 'Anzahl der Runden',
  settingScoreFreq: 'Punktestand alle N Runden',
  settingScoreFreqOff: 'Nur am Ende',
  settingStartLock: '3-Sekunden-Startposition-Sperre',
  settingStartLockHint: 'Im Original bleibt man zu Beginn jeder Runde mindestens 3 Sekunden an der Startposition.',
  settingAdaptive: 'Adaptive Punkteanpassung',
  settingAdaptiveHint: 'Optionaler Labor-Algorithmus passt die Punkteskala auf 7–8 Punkte pro Abruf an. Standardmäßig aus für direkte Genauigkeitspunkte.',
  settingRetrievalMode: 'Abruf-Modi',
  modeBoth: 'Beide (Allozentrisch + Egozentrisch)',
  modeAllocentric: 'Nur Allozentrisch',
  modeEgocentric: 'Nur Egozentrisch',
  settingAudio: 'Ton & Sprachanleitung',
  settingAmbient: 'Garten-Hintergrundgeräusche',
  settingVolume: 'Lautstärke',
  resetDefaults: 'Standardwerte',
  done: 'Fertig',
  feedbackPoints: (pts) => `+${pts}`,
  sharedBanner: (seed, rounds) => `Geteilte Sitzung · Seed ${seed} · ${rounds} Runden`,
  clearShared: 'Zurücksetzen',
  settingSeed: 'Sitzungs-Seed (optional)',
  settingSeedPlaceholder: 'Zufällig pro Spiel',
  settingSeedHint: 'Seed eingeben oder Link kopieren, damit zwei Personen exakt dieselben Durchgänge spielen.',
  copyShareLink: 'Link kopieren',
  linkCopied: 'Kopiert',
  sessionSeedLabel: (seed) => `Sitzungs-Seed: ${seed}`,
  replaySameSeed: 'Gleichen Seed wiederholen',
  newRandomSession: 'Neu (zufällig)',
  licenseFooterPrefix: 'Adaptiert vom Garden Game (Bonn Spatial Memory Lab) · GPL-3.0 · ',
  sourceCodeLink: 'Quellcode & Lizenz',
};

export function getStrings(language: Language): UIStrings {
  return language === 'GER' ? GER : ENG;
}
