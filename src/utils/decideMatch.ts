import type {
  DecisionComparisonResult,
  DecisionOption,
  DecisionParticipant,
} from '../types';

/** Generates a uniform random float in [0, 1) using crypto when available. */
export function secureRandomFloat(): number {
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buffer = new Uint32Array(1);
    cryptoObj.getRandomValues(buffer);
    return buffer[0] / 0x100000000;
  }
  return Math.random();
}

/** Picks one random option strictly from `options`, never outside eligible choices. */
export function pickRandomOption(
  options: DecisionOption[],
  randomFn: () => number = secureRandomFloat,
): DecisionOption {
  if (options.length === 0) {
    throw new Error('Cannot pick a random option from an empty list.');
  }
  const raw = randomFn();
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999999) : 0;
  const index = Math.floor(clamped * options.length);
  return options[index];
}

/** Validates participant names: at least 2 participants, >= 2 chars, unique case-insensitively. */
export function validateParticipants(names: string[]): string | null {
  if (names.length < 2) {
    return 'Add at least two participants to start deciding together.';
  }
  const seen = new Set<string>();
  for (const raw of names) {
    const trimmed = raw.trim();
    if (!trimmed) {
      return 'Please enter a name for every participant.';
    }
    if (trimmed.length < 2) {
      return 'Participant names must be at least 2 characters long.';
    }
    const lower = trimmed.toLowerCase();
    if (seen.has(lower)) {
      return 'Each participant needs a different name.';
    }
    seen.add(lower);
  }
  return null;
}

/**
 * Evaluates all participants' selections against the Smart Decision Algorithm:
 * - Case C (`identical`): All participants chose the exact same non-empty set -> randomly pick one from commonOptions.
 * - Case A (`partial`): Some common options exist across all participants, but sets differ -> show commonOptions for confirmation.
 * - Case B (`no-match`): No option is shared by all participants -> launch wheel with deduplicated union (`eligibleOptions`).
 */
export function evaluateDecision(
  participants: DecisionParticipant[],
  catalog: DecisionOption[],
  randomFn: () => number = secureRandomFloat,
): DecisionComparisonResult {
  if (participants.length < 2) {
    throw new Error('At least two participants are required to compare choices.');
  }
  if (catalog.length === 0) {
    throw new Error('Add or choose at least one valid option before comparing.');
  }

  const catalogById = new Map(catalog.map((opt) => [opt.id, opt]));

  // Normalize & deduplicate each participant's selections against valid catalog options.
  const normalizedSets: Set<string>[] = participants.map((participant) => {
    const validUnique = new Set<string>();
    for (const id of participant.selectedIds) {
      if (catalogById.has(id)) {
        validUnique.add(id);
      }
    }
    if (validUnique.size === 0) {
      throw new Error(`${participant.name} must select at least one valid option.`);
    }
    return validUnique;
  });

  // Preserve catalog order and guarantee zero duplicates in eligible & common sets.
  const eligibleOptions: DecisionOption[] = [];
  const commonOptions: DecisionOption[] = [];

  for (const option of catalog) {
    const pickedByAnyone = normalizedSets.some((set) => set.has(option.id));
    if (!pickedByAnyone) continue;
    eligibleOptions.push(option);

    const pickedByEveryone = normalizedSets.every((set) => set.has(option.id));
    if (pickedByEveryone) {
      commonOptions.push(option);
    }
  }

  const participantPicks = participants.map((participant, index) => ({
    participant,
    options: catalog.filter((option) => normalizedSets[index].has(option.id)),
  }));

  // Intersection == Union (and non-empty) iff every participant selected the exact same set.
  if (commonOptions.length > 0 && commonOptions.length === eligibleOptions.length) {
    return {
      matchCase: 'identical',
      commonOptions,
      eligibleOptions,
      participantPicks,
      autoSelectedOption: pickRandomOption(commonOptions, randomFn),
    };
  }

  if (commonOptions.length > 0) {
    return {
      matchCase: 'partial',
      commonOptions,
      eligibleOptions,
      participantPicks,
      autoSelectedOption: null,
    };
  }

  return {
    matchCase: 'no-match',
    commonOptions: [],
    eligibleOptions,
    participantPicks,
    autoSelectedOption: null,
  };
}
