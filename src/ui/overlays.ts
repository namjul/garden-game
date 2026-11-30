import { getAnimalDisplayName, getAnimalRetrievalName } from '../game/animals';
import type { GameSnapshot } from '../game/session';
import {
  DEFAULT_SETTINGS,
  MAX_MEMORY_POINTS,
  type GameSettings,
  type Language,
  type RecallRecord,
  type RetrievalMode,
} from '../game/types';
import { getStrings } from '../i18n/strings';
import type { AllocentricAnchors, EgocentricAnchors, ProjectedAnchor } from '../scene/gardenRenderer';

export type ScreenMode = 'menu' | 'settings' | 'playing' | 'paused';

export interface ShareUIState {
  customSeed: string;
  activeSessionSeed: string;
  isFromSharedUrl: boolean;
}

export interface UICallbacks {
  onStartGame: (seedOverride?: string) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onUpdateCustomSeed: (seed: string) => void;
  onClearSharedSession: () => void;
  onCopyShareLink: (seed?: string) => Promise<string>;
  onGuideOpened: () => void;
  onResetSettings: () => void;
  onConfirmAction: () => void;
  onSkipAudio: () => void;
  onTogglePause: () => void;
  onResumeGame: () => void;
  onQuitToMenu: () => void;
  onToggleMute: () => void;
  onTouchSteering: (forward: number, turn: number) => void;
  onTouchSprint: (active: boolean) => void;
}

export interface UIController {
  sync(
    screen: ScreenMode,
    settings: GameSettings,
    shareState: ShareUIState,
    snapshot: GameSnapshot | null,
    isTouch: boolean,
    alloAnchors: AllocentricAnchors | null,
    egoAnchors: EgocentricAnchors | null,
  ): void;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function clampAnchor(
  anchor: ProjectedAnchor,
  padLeft: number,
  padRight: number,
  padTop: number,
  padBottom: number,
): ProjectedAnchor {
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;
  return {
    x: Math.max(padLeft, Math.min(w - padRight, anchor.x)),
    y: Math.max(padTop, Math.min(h - padBottom, anchor.y)),
  };
}

function buildScoreChartSVG(
  records: readonly RecallRecord[],
  maxTrialIdx: number,
  xLabel: string,
  yLabel: string,
): string {
  const width = 520;
  const height = 240;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 38;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const byTrial = new Map<number, { sum: number; count: number }>();
  for (const r of records) {
    const entry = byTrial.get(r.trialIdx) ?? { sum: 0, count: 0 };
    entry.sum += r.points;
    entry.count += 1;
    byTrial.set(r.trialIdx, entry);
  }

  const maxX = Math.max(1, maxTrialIdx);
  const sortedTrials = Array.from(byTrial.keys()).sort((a, b) => a - b);
  const points: Array<{ x: number; y: number; trial: number; pct: number }> = [];
  for (const trial of sortedTrials) {
    const entry = byTrial.get(trial)!;
    const normX = trial / maxX;
    const normY = entry.sum / (MAX_MEMORY_POINTS * entry.count);
    points.push({
      x: padL + normX * plotW,
      y: padT + (1 - normY) * plotH,
      trial,
      pct: Math.round(normY * 100),
    });
  }

  const polyline =
    points.length > 1
      ? `<polyline fill="none" stroke="#236b38" stroke-width="2.5" stroke-linejoin="round" points="${points
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(' ')}" />`
      : '';

  const dots = points
    .map(
      (p) =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#236b38" stroke="#ffffff" stroke-width="1.5"><title>${xLabel} ${p.trial}: ${p.pct}%</title></circle>`,
    )
    .join('');

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((frac) => {
      const y = padT + (1 - frac) * plotH;
      const pct = Math.round(frac * 100);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" stroke="#dce4de" stroke-dasharray="3 3" /><text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#526457">${pct}%</text>`;
    })
    .join('');

  return `<svg class="score-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${yLabel} vs ${xLabel}">
    ${gridLines}
    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${height - padB}" stroke="#263329" stroke-width="1.5" />
    <line x1="${padL}" y1="${height - padB}" x2="${width - padR}" y2="${height - padB}" stroke="#263329" stroke-width="1.5" />
    ${polyline}
    ${dots}
    <text x="${padL}" y="${height - padB + 16}" text-anchor="middle" font-size="11" fill="#526457">0</text>
    <text x="${width - padR}" y="${height - padB + 16}" text-anchor="middle" font-size="11" fill="#526457">${maxX}</text>
    <text x="${(padL + width - padR) / 2}" y="${height - 6}" text-anchor="middle" font-size="12" font-weight="600" fill="#1d2b21">${xLabel}</text>
    <text x="14" y="${(padT + height - padB) / 2}" text-anchor="middle" font-size="12" font-weight="600" fill="#1d2b21" transform="rotate(-90 14 ${(padT + height - padB) / 2})">${yLabel}</text>
  </svg>`;
}

export function createUI(root: HTMLElement, callbacks: UICallbacks): UIController {
  root.innerHTML = '';

  const fadeCurtain = el('div', 'fade-curtain');
  root.appendChild(fadeCurtain);

  const menuBackdrop = el('div', 'backdrop-center interactive hidden');
  const menuCard = el('div', 'card');
  menuBackdrop.appendChild(menuCard);
  root.appendChild(menuBackdrop);

  const settingsBackdrop = el('div', 'backdrop-center interactive hidden');
  const settingsCard = el('div', 'card card-wide');
  settingsBackdrop.appendChild(settingsCard);
  root.appendChild(settingsBackdrop);

  const guideBackdrop = el('div', 'backdrop-center interactive hidden');
  const guideCard = el('div', 'card card-wide');
  guideBackdrop.appendChild(guideCard);
  root.appendChild(guideBackdrop);

  const pauseBackdrop = el('div', 'backdrop-center interactive hidden');
  const pauseCard = el('div', 'card');
  pauseBackdrop.appendChild(pauseCard);
  root.appendChild(pauseBackdrop);

  const scoreBackdrop = el('div', 'backdrop-center interactive hidden');
  const scoreCard = el('div', 'card card-wide');
  scoreBackdrop.appendChild(scoreCard);
  root.appendChild(scoreBackdrop);

  const hudLayer = el('div', 'hidden');
  root.appendChild(hudLayer);

  const topRight = el('div', 'hud-top-right interactive');
  const muteBtn = el('button', 'btn btn-subtle', '🔊');
  muteBtn.type = 'button';
  muteBtn.addEventListener('click', () => callbacks.onToggleMute());
  const pauseBtn = el('button', 'btn btn-subtle', '❚❚');
  pauseBtn.type = 'button';
  pauseBtn.addEventListener('click', () => callbacks.onTogglePause());
  topRight.append(muteBtn, pauseBtn);
  hudLayer.appendChild(topRight);

  const bottomLeft = el('div', 'hud-bottom-left');
  const feedbackBadge = el('div', 'feedback-badge hidden');
  const scorePill = el('div', 'hud-pill');
  const roundPill = el('div', 'hud-pill hud-pill-sub');
  bottomLeft.append(feedbackBadge, scorePill, roundPill);
  hudLayer.appendChild(bottomLeft);

  const startPosBanner = el('div', 'start-position-banner interactive hidden');
  const startPosTitle = el('div', 'start-position-title');
  const startPosSub = el('div', 'start-position-sub');
  const startPosBtn = el('button', 'btn btn-primary');
  startPosBtn.type = 'button';
  startPosBtn.addEventListener('click', () => callbacks.onConfirmAction());
  startPosBanner.append(startPosTitle, startPosSub, startPosBtn);
  hudLayer.appendChild(startPosBanner);

  const animalBanner = el('div', 'animal-banner hidden');
  hudLayer.appendChild(animalBanner);

  const explanationPill = el('div', 'explanation-pill interactive hidden');
  const expDot = el('span', 'explanation-dot');
  const expText = el('span');
  const skipAudioBtn = el('button', 'btn btn-subtle');
  skipAudioBtn.type = 'button';
  skipAudioBtn.addEventListener('click', () => callbacks.onSkipAudio());
  explanationPill.append(expDot, expText, skipAudioBtn);
  hudLayer.appendChild(explanationPill);

  const retrievalQuestion = el('div', 'retrieval-question hidden');
  hudLayer.appendChild(retrievalQuestion);

  const mapLabelsLayer = el('div', 'hidden');
  hudLayer.appendChild(mapLabelsLayer);

  const alloLabelNodes = {
    north: el('div', 'map-label map-label-top map-label-north'),
    south: el('div', 'map-label map-label-bottom'),
    east: el('div', 'map-label map-label-right'),
    west: el('div', 'map-label map-label-left'),
  };
  const egoLabelNodes = {
    ahead: el('div', 'map-label map-label-top'),
    behind: el('div', 'map-label map-label-bottom'),
    right: el('div', 'map-label map-label-right'),
    left: el('div', 'map-label map-label-left'),
    close: el('div', 'map-label'),
    far: el('div', 'map-label map-label-far'),
  };
  Object.values(alloLabelNodes).forEach((n) => mapLabelsLayer.appendChild(n));
  Object.values(egoLabelNodes).forEach((n) => mapLabelsLayer.appendChild(n));

  const bottomRight = el('div', 'hud-bottom-right interactive');
  const confirmBtn = el('button', 'btn btn-primary hidden');
  confirmBtn.type = 'button';
  confirmBtn.addEventListener('click', () => callbacks.onConfirmAction());
  const touchSprintBtn = el('button', 'touch-sprint-btn hidden');
  touchSprintBtn.type = 'button';
  touchSprintBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    touchSprintBtn.classList.add('active');
    callbacks.onTouchSprint(true);
  });
  const endSprint = () => {
    touchSprintBtn.classList.remove('active');
    callbacks.onTouchSprint(false);
  };
  touchSprintBtn.addEventListener('pointerup', endSprint);
  touchSprintBtn.addEventListener('pointercancel', endSprint);
  touchSprintBtn.addEventListener('pointerleave', endSprint);
  bottomRight.append(confirmBtn, touchSprintBtn);
  hudLayer.appendChild(bottomRight);

  const joystickZone = el('div', 'joystick-zone interactive hidden');
  const joystickKnob = el('div', 'joystick-knob');
  joystickZone.appendChild(joystickKnob);
  hudLayer.appendChild(joystickZone);

  let activeJoystickPointerId: number | null = null;
  function updateJoystick(clientX: number, clientY: number): void {
    const rect = joystickZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    const normX = dx / maxR;
    const normY = -dy / maxR;
    const forward = normY > 0.15 ? (normY - 0.15) / 0.85 : 0;
    const turn = Math.abs(normX) > 0.12 ? normX : 0;
    callbacks.onTouchSteering(forward, turn);
  }
  function resetJoystick(): void {
    activeJoystickPointerId = null;
    joystickKnob.style.transform = 'translate(0px, 0px)';
    callbacks.onTouchSteering(0, 0);
  }
  joystickZone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    activeJoystickPointerId = e.pointerId;
    joystickZone.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  });
  joystickZone.addEventListener('pointermove', (e) => {
    if (activeJoystickPointerId !== e.pointerId) return;
    updateJoystick(e.clientX, e.clientY);
  });
  joystickZone.addEventListener('pointerup', (e) => {
    if (activeJoystickPointerId !== e.pointerId) return;
    resetJoystick();
  });
  joystickZone.addEventListener('pointercancel', resetJoystick);

  let renderedMenuKey = '';
  let renderedSettingsKey = '';
  let renderedGuideKey = '';
  let renderedPauseKey = '';
  let renderedScoreKey = '';
  let openedSettingsFromMenu = true;
  let guideReturnTarget: 'menu' | 'pause' = 'menu';

  function renderGuide(settings: GameSettings): void {
    const key = settings.language;
    if (key === renderedGuideKey) return;
    renderedGuideKey = key;
    const s = getStrings(settings.language);
    guideCard.innerHTML = '';

    guideCard.appendChild(el('h2', undefined, s.guideTitle));

    for (const sec of s.guideSections) {
      const sectionEl = el('section', 'guide-section');
      sectionEl.appendChild(el('h3', undefined, sec.heading));

      if (sec.paragraphs) {
        for (const text of sec.paragraphs) {
          sectionEl.appendChild(el('p', undefined, text));
        }
      }

      if (sec.cards) {
        const grid = el('div', 'guide-grid');
        for (const card of sec.cards) {
          const cardEl = el('div', 'guide-card');
          cardEl.append(
            el('div', 'guide-card-title', card.heading),
            el('div', 'guide-card-body', card.body),
          );
          grid.appendChild(cardEl);
        }
        sectionEl.appendChild(grid);
      }

      if (sec.bullets) {
        const list = el('ul', 'guide-list');
        for (const item of sec.bullets) {
          list.appendChild(el('li', undefined, item));
        }
        sectionEl.appendChild(list);
      }

      if (sec.note) {
        sectionEl.appendChild(el('div', 'guide-note', sec.note));
      }

      guideCard.appendChild(sectionEl);
    }

    const actions = el('div', 'centered-actions');
    const doneBtn = el('button', 'btn btn-primary', s.done);
    doneBtn.type = 'button';
    doneBtn.addEventListener('click', () => {
      guideBackdrop.classList.add('hidden');
      if (guideReturnTarget === 'menu') {
        menuBackdrop.classList.remove('hidden');
      } else {
        pauseBackdrop.classList.remove('hidden');
      }
    });
    actions.appendChild(doneBtn);
    guideCard.appendChild(actions);
  }

  function openGuide(settings: GameSettings, from: 'menu' | 'pause'): void {
    callbacks.onGuideOpened();
    guideReturnTarget = from;
    renderedGuideKey = '';
    if (from === 'menu') {
      menuBackdrop.classList.add('hidden');
    } else {
      pauseBackdrop.classList.add('hidden');
    }
    guideBackdrop.classList.remove('hidden');
    renderGuide(settings);
  }

  function attachCopyAction(button: HTMLButtonElement, defaultLabel: string, copiedLabel: string, getSeed?: () => string | undefined): void {
    let resetTimer: number | null = null;
    button.addEventListener('click', () => {
      callbacks
        .onCopyShareLink(getSeed ? getSeed() : undefined)
        .then(() => {
          button.textContent = copiedLabel;
          if (resetTimer !== null) window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(() => {
            button.textContent = defaultLabel;
          }, 1800);
        })
        .catch(() => {});
    });
  }

  function renderStartMenu(settings: GameSettings, shareState: ShareUIState): void {
    const key = `${settings.language}:${settings.skipTraining}:${settings.numTrials}:${shareState.customSeed}:${shareState.isFromSharedUrl}`;
    if (key === renderedMenuKey) return;
    renderedMenuKey = key;
    const s = getStrings(settings.language);
    menuCard.innerHTML = '';

    menuCard.append(el('h1', undefined, s.title), el('p', 'subtitle', s.subtitle));

    if (shareState.isFromSharedUrl && shareState.customSeed) {
      const banner = el('div', 'shared-banner');
      banner.appendChild(el('span', undefined, s.sharedBanner(shareState.customSeed, settings.numTrials)));
      const clearBtn = el('button', 'btn btn-subtle', s.clearShared);
      clearBtn.type = 'button';
      clearBtn.addEventListener('click', () => callbacks.onClearSharedSession());
      banner.appendChild(clearBtn);
      menuCard.appendChild(banner);
    } else if (shareState.customSeed) {
      const banner = el('div', 'shared-banner');
      banner.appendChild(el('span', undefined, s.sessionSeedLabel(shareState.customSeed)));
      const copyBtn = el('button', 'btn btn-subtle', s.copyShareLink);
      copyBtn.type = 'button';
      attachCopyAction(copyBtn, s.copyShareLink, s.linkCopied, () => shareState.customSeed);
      banner.appendChild(copyBtn);
      menuCard.appendChild(banner);
    }

    const langRow = el('div', 'segmented');
    const engBtn = el('button', `btn ${settings.language === 'ENG' ? 'btn-active' : ''}`, s.english);
    engBtn.type = 'button';
    engBtn.addEventListener('click', () =>
      callbacks.onUpdateSettings({ ...settings, language: 'ENG' }),
    );
    const gerBtn = el('button', `btn ${settings.language === 'GER' ? 'btn-active' : ''}`, s.german);
    gerBtn.type = 'button';
    gerBtn.addEventListener('click', () =>
      callbacks.onUpdateSettings({ ...settings, language: 'GER' }),
    );
    langRow.append(engBtn, gerBtn);
    menuCard.appendChild(langRow);

    const skipLabel = el('label', 'checkbox-row');
    const skipText = el('span', undefined, s.skipTraining);
    const skipInput = el('input');
    skipInput.type = 'checkbox';
    skipInput.checked = settings.skipTraining;
    skipInput.addEventListener('change', () =>
      callbacks.onUpdateSettings({ ...settings, skipTraining: skipInput.checked }),
    );
    skipLabel.append(skipText, skipInput);
    menuCard.appendChild(skipLabel);

    const actions = el('div', 'menu-actions');
    const startBtn = el('button', 'btn btn-primary', s.startGame);
    startBtn.type = 'button';
    startBtn.addEventListener('click', () => callbacks.onStartGame());
    const guideBtn = el('button', 'btn', s.guide);
    guideBtn.type = 'button';
    guideBtn.addEventListener('click', () => openGuide(settings, 'menu'));
    const settingsBtn = el('button', 'btn', s.settings);
    settingsBtn.type = 'button';
    settingsBtn.addEventListener('click', () => {
      openedSettingsFromMenu = true;
      renderedSettingsKey = '';
      menuBackdrop.classList.add('hidden');
      settingsBackdrop.classList.remove('hidden');
      renderSettings(settings, shareState);
    });
    actions.append(startBtn, guideBtn, settingsBtn);
    menuCard.appendChild(actions);

    menuCard.appendChild(el('p', 'controls-note', s.controlsSummary));

    const licenseFooter = el('p', 'license-footer');
    licenseFooter.append(document.createTextNode(s.licenseFooterPrefix));
    const sourceLink = el('a', undefined, s.sourceCodeLink);
    sourceLink.href = 'https://github.com/namjul/garden-game';
    sourceLink.target = '_blank';
    sourceLink.rel = 'noopener noreferrer';
    licenseFooter.appendChild(sourceLink);
    menuCard.appendChild(licenseFooter);
  }

  function renderSettings(settings: GameSettings, shareState: ShareUIState): void {
    const key = `${JSON.stringify(settings)}:${shareState.customSeed}`;
    if (key === renderedSettingsKey) return;
    renderedSettingsKey = key;
    const s = getStrings(settings.language);
    settingsCard.innerHTML = '';

    settingsCard.appendChild(el('h2', undefined, s.settingsTitle));

    const update = (patch: Partial<GameSettings>) => {
      const next = { ...settings, ...patch };
      callbacks.onUpdateSettings(next);
      renderSettings(next, shareState);
    };

    const langGroup = el('div', 'setting-group');
    langGroup.appendChild(el('div', 'setting-label', s.languageLabel));
    const langBtns = el('div', 'segmented');
    for (const [lang, label] of [
      ['ENG', s.english],
      ['GER', s.german],
    ] as Array<[Language, string]>) {
      const b = el('button', `btn ${settings.language === lang ? 'btn-active' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => update({ language: lang }));
      langBtns.appendChild(b);
    }
    langGroup.appendChild(langBtns);
    settingsCard.appendChild(langGroup);

    const trialsGroup = el('div', 'setting-group');
    trialsGroup.appendChild(el('div', 'setting-label', s.settingTrials));
    const trialRow = el('div', 'preset-row');
    for (const preset of [4, 12, 24, 60]) {
      const b = el(
        'button',
        `btn ${settings.numTrials === preset ? 'btn-active' : ''}`,
        String(preset),
      );
      b.type = 'button';
      b.addEventListener('click', () => update({ numTrials: preset }));
      trialRow.appendChild(b);
    }
    const trialInput = el('input', 'number-input');
    trialInput.type = 'number';
    trialInput.min = '1';
    trialInput.max = '120';
    trialInput.value = String(settings.numTrials);
    trialInput.addEventListener('change', () => {
      const parsed = Number(trialInput.value);
      if (Number.isFinite(parsed) && parsed >= 1) {
        update({ numTrials: Math.max(1, Math.min(120, Math.round(parsed))) });
      }
    });
    trialRow.appendChild(trialInput);
    trialsGroup.appendChild(trialRow);
    settingsCard.appendChild(trialsGroup);

    const freqGroup = el('div', 'setting-group');
    freqGroup.appendChild(el('div', 'setting-label', s.settingScoreFreq));
    const freqRow = el('div', 'preset-row');
    for (const [val, label] of [
      [0, s.settingScoreFreqOff],
      [2, '2'],
      [4, '4'],
      [10, '10'],
    ] as Array<[number, string]>) {
      const b = el('button', `btn ${settings.scoreFrequency === val ? 'btn-active' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => update({ scoreFrequency: val }));
      freqRow.appendChild(b);
    }
    freqGroup.appendChild(freqRow);
    settingsCard.appendChild(freqGroup);

    const modeGroup = el('div', 'setting-group');
    modeGroup.appendChild(el('div', 'setting-label', s.settingRetrievalMode));
    const modeRow = el('div', 'segmented segmented-3');
    for (const [mode, label] of [
      ['both', s.modeBoth],
      ['allocentric', s.modeAllocentric],
      ['egocentric', s.modeEgocentric],
    ] as Array<[RetrievalMode, string]>) {
      const b = el('button', `btn ${settings.retrievalMode === mode ? 'btn-active' : ''}`, label);
      b.type = 'button';
      b.addEventListener('click', () => update({ retrievalMode: mode }));
      modeRow.appendChild(b);
    }
    modeGroup.appendChild(modeRow);
    settingsCard.appendChild(modeGroup);

    const lockGroup = el('div', 'setting-group');
    const lockRow = el('label', 'checkbox-row');
    const lockCheck = el('input');
    lockCheck.type = 'checkbox';
    lockCheck.checked = settings.enforceStartLock;
    lockCheck.addEventListener('change', () => update({ enforceStartLock: lockCheck.checked }));
    lockRow.append(el('span', undefined, s.settingStartLock), lockCheck);
    lockGroup.append(lockRow, el('p', 'setting-hint', s.settingStartLockHint));
    settingsCard.appendChild(lockGroup);

    const adaptGroup = el('div', 'setting-group');
    const adaptRow = el('label', 'checkbox-row');
    const adaptCheck = el('input');
    adaptCheck.type = 'checkbox';
    adaptCheck.checked = settings.adaptiveScoring;
    adaptCheck.addEventListener('change', () => update({ adaptiveScoring: adaptCheck.checked }));
    adaptRow.append(el('span', undefined, s.settingAdaptive), adaptCheck);
    adaptGroup.append(adaptRow, el('p', 'setting-hint', s.settingAdaptiveHint));
    settingsCard.appendChild(adaptGroup);

    const audioGroup = el('div', 'setting-group');
    const audioRow = el('label', 'checkbox-row');
    const audioCheck = el('input');
    audioCheck.type = 'checkbox';
    audioCheck.checked = settings.audioEnabled;
    audioCheck.addEventListener('change', () => update({ audioEnabled: audioCheck.checked }));
    audioRow.append(el('span', undefined, s.settingAudio), audioCheck);

    const ambRow = el('label', 'checkbox-row');
    ambRow.style.marginTop = '8px';
    const ambCheck = el('input');
    ambCheck.type = 'checkbox';
    ambCheck.checked = settings.ambientEnabled;
    ambCheck.disabled = !settings.audioEnabled;
    ambCheck.addEventListener('change', () => update({ ambientEnabled: ambCheck.checked }));
    ambRow.append(el('span', undefined, s.settingAmbient), ambCheck);

    const volLabel = el(
      'div',
      'setting-label',
      `${s.settingVolume}: ${Math.round(settings.volume * 100)}%`,
    );
    volLabel.style.marginTop = '10px';
    const volRange = el('input', 'range-input');
    volRange.type = 'range';
    volRange.min = '0';
    volRange.max = '100';
    volRange.value = String(Math.round(settings.volume * 100));
    volRange.addEventListener('input', () => update({ volume: Number(volRange.value) / 100 }));

    audioGroup.append(audioRow, ambRow, volLabel, volRange);
    settingsCard.appendChild(audioGroup);

    const seedGroup = el('div', 'setting-group');
    seedGroup.appendChild(el('div', 'setting-label', s.settingSeed));
    const seedRow = el('div', 'seed-row');
    const seedInput = el('input', 'text-input');
    seedInput.type = 'text';
    seedInput.maxLength = 32;
    seedInput.placeholder = s.settingSeedPlaceholder;
    seedInput.value = shareState.customSeed;
    seedInput.addEventListener('input', () => {
      callbacks.onUpdateCustomSeed(seedInput.value);
    });
    const copySeedBtn = el('button', 'btn', s.copyShareLink);
    copySeedBtn.type = 'button';
    copySeedBtn.addEventListener('click', () => {
      callbacks
        .onCopyShareLink(seedInput.value.trim() || undefined)
        .then((usedSeed) => {
          seedInput.value = usedSeed;
          copySeedBtn.textContent = s.linkCopied;
          window.setTimeout(() => {
            copySeedBtn.textContent = s.copyShareLink;
          }, 1800);
        })
        .catch(() => {});
    });
    seedRow.append(seedInput, copySeedBtn);
    seedGroup.append(seedRow, el('p', 'setting-hint', s.settingSeedHint));
    settingsCard.appendChild(seedGroup);

    const footer = el('div', 'settings-footer');
    const resetBtn = el('button', 'btn', s.resetDefaults);
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => {
      callbacks.onResetSettings();
      renderSettings({ ...DEFAULT_SETTINGS }, { ...shareState, customSeed: '', isFromSharedUrl: false });
    });
    const doneBtn = el('button', 'btn btn-primary', s.done);
    doneBtn.type = 'button';
    doneBtn.addEventListener('click', () => {
      settingsBackdrop.classList.add('hidden');
      if (openedSettingsFromMenu) {
        menuBackdrop.classList.remove('hidden');
      }
    });
    footer.append(resetBtn, doneBtn);
    settingsCard.appendChild(footer);
  }

  function renderPause(settings: GameSettings): void {
    const key = settings.language;
    if (key === renderedPauseKey) return;
    renderedPauseKey = key;
    const s = getStrings(settings.language);
    pauseCard.innerHTML = '';

    pauseCard.appendChild(el('h2', undefined, s.pauseTitle));
    const actions = el('div', 'menu-actions');
    const resumeBtn = el('button', 'btn btn-primary', s.resumeGame);
    resumeBtn.type = 'button';
    resumeBtn.addEventListener('click', () => callbacks.onResumeGame());
    const guideBtn = el('button', 'btn', s.guide);
    guideBtn.type = 'button';
    guideBtn.addEventListener('click', () => openGuide(settings, 'pause'));
    const quitBtn = el('button', 'btn', s.quitToMenu);
    quitBtn.type = 'button';
    quitBtn.addEventListener('click', () => callbacks.onQuitToMenu());
    actions.append(resumeBtn, guideBtn, quitBtn);
    pauseCard.appendChild(actions);
  }

  function renderScoreScreen(
    settings: GameSettings,
    shareState: ShareUIState,
    snapshot: GameSnapshot,
  ): void {
    const key = `${settings.language}:${snapshot.kind}:${snapshot.periodIdx}:${snapshot.playerScore}:${snapshot.records.length}:${snapshot.explanationPlaying}:${shareState.activeSessionSeed}`;
    if (key === renderedScoreKey) return;
    renderedScoreKey = key;
    const s = getStrings(settings.language);
    scoreCard.innerHTML = '';

    if (snapshot.kind === 'End') {
      scoreCard.appendChild(el('h1', undefined, s.completedTitle));
      scoreCard.appendChild(el('p', 'subtitle', s.completedBody(snapshot.playerScore)));

      const alloRecs = snapshot.records.filter((r) => r.type === 'Allo');
      const egoRecs = snapshot.records.filter((r) => r.type === 'Ego');
      const stats = el('div', 'summary-stats');
      if (alloRecs.length > 0) {
        const avg = alloRecs.reduce((acc, r) => acc + r.points, 0) / alloRecs.length;
        const box = el('div', 'stat-box');
        box.append(el('div', 'stat-label', s.alloAvgLabel), el('div', 'stat-value', `${avg.toFixed(1)} / 10`));
        stats.appendChild(box);
      }
      if (egoRecs.length > 0) {
        const avg = egoRecs.reduce((acc, r) => acc + r.points, 0) / egoRecs.length;
        const box = el('div', 'stat-box');
        box.append(el('div', 'stat-label', s.egoAvgLabel), el('div', 'stat-value', `${avg.toFixed(1)} / 10`));
        stats.appendChild(box);
      }
      if (stats.childElementCount > 0) {
        scoreCard.appendChild(stats);
      }

      if (shareState.activeSessionSeed) {
        scoreCard.appendChild(
          el('p', 'seed-meta', s.sessionSeedLabel(shareState.activeSessionSeed)),
        );
      }

      scoreCard.appendChild(el('p', 'subtitle', s.completedThanks));
      const actions = el('div', 'centered-actions');
      const copyBtn = el('button', 'btn', s.copyShareLink);
      copyBtn.type = 'button';
      attachCopyAction(copyBtn, s.copyShareLink, s.linkCopied, () => shareState.activeSessionSeed);
      const replayBtn = el('button', 'btn btn-primary', s.replaySameSeed);
      replayBtn.type = 'button';
      replayBtn.addEventListener('click', () =>
        callbacks.onStartGame(shareState.activeSessionSeed),
      );
      const newRandBtn = el('button', 'btn', s.newRandomSession);
      newRandBtn.type = 'button';
      newRandBtn.addEventListener('click', () => callbacks.onStartGame(''));
      const menuBtn = el('button', 'btn', s.mainMenu);
      menuBtn.type = 'button';
      menuBtn.addEventListener('click', () => callbacks.onQuitToMenu());
      actions.append(copyBtn, replayBtn, newRandBtn, menuBtn);
      scoreCard.appendChild(actions);
      return;
    }

    scoreCard.appendChild(el('h1', undefined, `${s.scorePrefix}: ${snapshot.playerScore}`));
    const chartWrap = el('div', 'score-chart-wrap');
    chartWrap.innerHTML = buildScoreChartSVG(
      snapshot.records,
      snapshot.maxTrialIdx,
      s.roundAxis,
      s.pointsAxis,
    );
    scoreCard.appendChild(chartWrap);

    if (!snapshot.explanationPlaying) {
      scoreCard.appendChild(el('p', 'score-continue-hint', s.pressXToContinue));
      const actions = el('div', 'centered-actions');
      const contBtn = el('button', 'btn btn-primary', s.continueAction);
      contBtn.type = 'button';
      contBtn.addEventListener('click', () => callbacks.onConfirmAction());
      actions.appendChild(contBtn);
      scoreCard.appendChild(actions);
    }
  }

  return {
    sync(
      screen: ScreenMode,
      settings: GameSettings,
      shareState: ShareUIState,
      snapshot: GameSnapshot | null,
      isTouch: boolean,
      alloAnchors: AllocentricAnchors | null,
      egoAnchors: EgocentricAnchors | null,
    ): void {
      const s = getStrings(settings.language);

      if (screen === 'menu') {
        fadeCurtain.style.opacity = '0';
        hudLayer.classList.add('hidden');
        pauseBackdrop.classList.add('hidden');
        scoreBackdrop.classList.add('hidden');
        if (
          settingsBackdrop.classList.contains('hidden') &&
          guideBackdrop.classList.contains('hidden')
        ) {
          menuBackdrop.classList.remove('hidden');
          renderStartMenu(settings, shareState);
        }
        return;
      }

      menuBackdrop.classList.add('hidden');
      settingsBackdrop.classList.add('hidden');

      if (!snapshot) {
        return;
      }

      fadeCurtain.style.opacity = String(snapshot.fadeAlpha);
      muteBtn.textContent = settings.audioEnabled ? '🔊' : '🔇';

      if (screen === 'paused') {
        if (guideBackdrop.classList.contains('hidden')) {
          pauseBackdrop.classList.remove('hidden');
          renderPause(settings);
        }
      } else {
        pauseBackdrop.classList.add('hidden');
        guideBackdrop.classList.add('hidden');
      }

      const isScoreOrEnd = snapshot.kind === 'Score' || snapshot.kind === 'End';
      if (isScoreOrEnd) {
        scoreBackdrop.classList.remove('hidden');
        renderScoreScreen(settings, shareState, snapshot);
      } else {
        scoreBackdrop.classList.add('hidden');
      }

      hudLayer.classList.remove('hidden');
      scorePill.textContent = `${s.pointsPrefix}: ${snapshot.playerScore}`;
      roundPill.textContent =
        snapshot.trialIdx === 0
          ? s.practiceRound
          : s.roundProgress(snapshot.trialIdx, snapshot.maxTrialIdx);
      bottomLeft.classList.toggle('hidden', isScoreOrEnd);

      if (snapshot.explanationPlaying && screen === 'playing') {
        explanationPill.classList.remove('hidden');
        expText.textContent = s.listeningExplanation;
        skipAudioBtn.textContent = s.skipAudio;
      } else {
        explanationPill.classList.add('hidden');
      }

      const showStartPos =
        snapshot.kind === 'Encoding' &&
        snapshot.encoding.subPhase === 'initialView' &&
        snapshot.fading === 'none';
      if (showStartPos) {
        startPosBanner.classList.remove('hidden');
        startPosTitle.textContent = s.startingPosition;
        const sec = Math.ceil(snapshot.encoding.initialViewRemaining);
        if (snapshot.explanationPlaying) {
          startPosSub.textContent = s.listeningExplanation;
          startPosBtn.classList.add('hidden');
        } else if (snapshot.encoding.playerReady && sec > 0) {
          startPosSub.textContent = s.readyWaiting(sec);
          startPosBtn.classList.add('hidden');
        } else if (sec > 0) {
          startPosSub.textContent = `${s.pressXToStart} · ${s.waitSeconds(sec)}`;
          startPosBtn.classList.remove('hidden');
          startPosBtn.textContent = s.startAction;
        } else {
          startPosSub.textContent = s.pressXToStart;
          startPosBtn.classList.remove('hidden');
          startPosBtn.textContent = s.startAction;
        }
      } else {
        startPosBanner.classList.add('hidden');
      }

      if (snapshot.kind === 'Encoding' && snapshot.encoding.collectedAnimalId) {
        animalBanner.classList.remove('hidden');
        animalBanner.textContent = getAnimalDisplayName(
          snapshot.encoding.collectedAnimalId,
          settings.language,
        );
      } else {
        animalBanner.classList.add('hidden');
      }

      const showTouchNav =
        isTouch &&
        screen === 'playing' &&
        snapshot.kind === 'Encoding' &&
        snapshot.encoding.subPhase === 'navigating' &&
        !snapshot.explanationPlaying &&
        snapshot.fading === 'none';
      joystickZone.classList.toggle('hidden', !showTouchNav);
      touchSprintBtn.classList.toggle('hidden', !showTouchNav);
      touchSprintBtn.textContent = s.sprintAction;
      if (!showTouchNav && activeJoystickPointerId !== null) {
        resetJoystick();
      }

      const isAllo = snapshot.kind === 'AllocentricRetrieval';
      const isEgo = snapshot.kind === 'EgocentricRetrieval';
      if ((isAllo || isEgo) && snapshot.retrieval.animalId) {
        retrievalQuestion.classList.remove('hidden');
        const animalRetName = getAnimalRetrievalName(
          snapshot.retrieval.animalId,
          settings.language,
        );
        retrievalQuestion.innerHTML = isAllo
          ? s.alloQuestion(animalRetName)
          : s.egoQuestion(animalRetName);

        const showConfirm =
          snapshot.retrieval.subPhase === 'responding' &&
          snapshot.fading === 'none' &&
          !snapshot.explanationPlaying;
        confirmBtn.classList.toggle('hidden', !showConfirm);
        confirmBtn.textContent = s.confirmAction;

        if (snapshot.retrieval.subPhase === 'feedback' && snapshot.retrieval.lastPoints !== null) {
          feedbackBadge.classList.remove('hidden');
          feedbackBadge.textContent = s.feedbackPoints(snapshot.retrieval.lastPoints);
        } else {
          feedbackBadge.classList.add('hidden');
        }

        mapLabelsLayer.classList.remove('hidden');
        Object.values(alloLabelNodes).forEach((n) => n.classList.toggle('hidden', !isAllo));
        Object.values(egoLabelNodes).forEach((n) => n.classList.toggle('hidden', !isEgo));

        if (isAllo && alloAnchors) {
          const pairs: Array<[HTMLElement, ProjectedAnchor, string, number, number, number, number]> = [
            [alloLabelNodes.north, alloAnchors.north, s.north, 36, 36, 92, 48],
            [alloLabelNodes.south, alloAnchors.south, s.south, 36, 36, 48, 48],
            [alloLabelNodes.east, alloAnchors.east, s.east, 12, 56, 72, 72],
            [alloLabelNodes.west, alloAnchors.west, s.west, 56, 12, 72, 72],
          ];
          for (const [node, raw, text, pL, pR, pT, pB] of pairs) {
            const p = clampAnchor(raw, pL, pR, pT, pB);
            node.textContent = text;
            node.style.left = `${p.x}px`;
            node.style.top = `${p.y}px`;
          }
        } else if (isEgo && egoAnchors) {
          const pairs: Array<[HTMLElement, ProjectedAnchor, string, number, number, number, number]> = [
            [egoLabelNodes.ahead, egoAnchors.ahead, s.ahead, 48, 48, 92, 48],
            [egoLabelNodes.behind, egoAnchors.behind, s.behind, 48, 48, 48, 48],
            [egoLabelNodes.right, egoAnchors.right, s.right, 12, 92, 72, 72],
            [egoLabelNodes.left, egoAnchors.left, s.left, 92, 12, 72, 72],
            [egoLabelNodes.close, egoAnchors.close, s.close, 36, 36, 72, 72],
          ];
          for (const [node, raw, text, pL, pR, pT, pB] of pairs) {
            const p = clampAnchor(raw, pL, pR, pT, pB);
            node.textContent = text;
            node.style.left = `${p.x}px`;
            node.style.top = `${p.y}px`;
          }
          const farPos = clampAnchor(egoAnchors.far, 12, 138, 72, 60);
          egoLabelNodes.far.innerHTML = `${s.farLine1}<span class="map-label-sub">${s.farLine2}</span>`;
          egoLabelNodes.far.style.left = `${farPos.x}px`;
          egoLabelNodes.far.style.top = `${farPos.y}px`;
        }
      } else {
        retrievalQuestion.classList.add('hidden');
        confirmBtn.classList.add('hidden');
        feedbackBadge.classList.add('hidden');
        mapLabelsLayer.classList.add('hidden');
      }
    },
  };
}
