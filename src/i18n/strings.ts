import type { Language } from '../game/types';

export interface UIStrings {
  title: string;
  subtitle: string;
  startGame: string;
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
}

const ENG: UIStrings = {
  title: 'Garden Game',
  subtitle: 'Practice allocentric and egocentric spatial memory in a 3D virtual garden.',
  startGame: 'Start',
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
  settingAdaptiveHint: 'Original lab algorithm adjusts point strictness toward 7–8 points per recall. Turn off for raw accuracy points.',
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
};

const GER: UIStrings = {
  title: 'Garden Game',
  subtitle: 'Üben Sie allozentrisches und egozentrisches Raumgedächtnis in einem virtuellen 3D-Garten.',
  startGame: 'Start',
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
  settingAdaptiveHint: 'Der Original-Algorithmus passt die Punkteskala auf 7–8 Punkte pro Abruf an. Deaktivieren für direkte Genauigkeitspunkte.',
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
};

export function getStrings(language: Language): UIStrings {
  return language === 'GER' ? GER : ENG;
}
