import {
  CATEGORY_META,
  CATEGORY_ORDER,
  QUESTIONS,
  QUESTION_IDS,
  questionsByCategory,
} from '../data/questions';
import type {
  Category,
  CategoryScore,
  ItemComparison,
  MatchResult,
  RatingMap,
} from '../types';

export const MAX_DIFFERENCE = 4;
export const TOTAL_ITEMS = QUESTION_IDS.length;

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function roundPercent(value: number): number {
  return Math.round(clampPercent(value));
}

/**
 * compatibility = 100 - ((sum of absolute differences / (n * 4)) * 100)
 * A single shared implementation is used for the overall score and every
 * category score so the maths can never drift between them.
 */
export function compatibility(
  ratingsA: RatingMap,
  ratingsB: RatingMap,
  ids: string[] = QUESTION_IDS,
): number {
  if (ids.length === 0) return 0;
  const sumOfDifferences = ids.reduce((sum, id) => {
    return sum + Math.abs((ratingsA[id] ?? 0) - (ratingsB[id] ?? 0));
  }, 0);
  return roundPercent(100 - (sumOfDifferences / (ids.length * MAX_DIFFERENCE)) * 100);
}

/** All 20 ids must be present exactly once with integer ratings from 1 to 5. */
export function validateRatings(ratings: RatingMap): boolean {
  const keys = Object.keys(ratings);
  if (keys.length !== TOTAL_ITEMS) return false;
  return QUESTION_IDS.every((id) => {
    const value = ratings[id];
    return Number.isInteger(value) && value >= 1 && value <= 5;
  });
}

function buildComparisons(ratingsA: RatingMap, ratingsB: RatingMap): ItemComparison[] {
  return QUESTIONS.map((item) => {
    const personA = ratingsA[item.id];
    const personB = ratingsB[item.id];
    return {
      itemId: item.id,
      name: item.name,
      category: item.category,
      personA,
      personB,
      difference: Math.abs(personA - personB),
    };
  });
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

function categoryScores(comparisons: ItemComparison[]): CategoryScore[] {
  return CATEGORY_ORDER.map((category: Category) => {
    const items = comparisons.filter((item) => item.category === category);
    const ids = items.map((item) => item.itemId);
    return {
      category,
      label: CATEGORY_META[category].label,
      score: compatibility(
        Object.fromEntries(items.map((i) => [i.itemId, i.personA])),
        Object.fromEntries(items.map((i) => [i.itemId, i.personB])),
        ids,
      ),
      averageA: mean(items.map((i) => i.personA)),
      averageB: mean(items.map((i) => i.personB)),
      itemCount: items.length,
    };
  });
}

function makeInsights(
  scores: CategoryScore[],
  mostInSync: ItemComparison[],
  biggest: ItemComparison,
  sharedFavorites: ItemComparison[],
  exactMatches: ItemComparison[],
): string[] {
  const insights: string[] = [];
  const strongest = [...scores].sort((a, b) => b.score - a.score)[0];
  const weakest = [...scores].sort((a, b) => a.score - b.score)[0];

  if (strongest && strongest.score >= 70) {
    insights.push(`Your strongest connection is ${strongest.label} at ${strongest.score}% match.`);
  } else if (strongest) {
    insights.push(`You connect most through ${strongest.label} (${strongest.score}%).`);
  }

  if (weakest && weakest.score < strongest.score && weakest.score < 70) {
    insights.push(`${weakest.label} is where your tastes differ most (${weakest.score}% match).`);
  }

  if (sharedFavorites.length > 0) {
    const names = sharedFavorites.slice(0, 3).map((item) => item.name);
    const joined = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
    insights.push(`You both love ${joined}.`);
  }

  if (exactMatches.length > 0) {
    const perfect = exactMatches.find((item) => item.personA === 5);
    if (perfect) {
      insights.push(`You both absolutely love ${perfect.name}!`);
    } else {
      insights.push(`You agree exactly on ${exactMatches.length} of 20 choices.`);
    }
  }

  if (biggest.difference >= 3) {
    const higher = biggest.personA > biggest.personB ? 'Person A' : 'Person B';
    insights.push(`Your biggest difference is ${biggest.name} — ${higher} rated it ${Math.abs(biggest.personA - biggest.personB)} points higher.`);
  }

  if (mostInSync[0]?.difference === 0) {
    insights.push(`${mostInSync[0].name} is your most in-sync choice.`);
  }

  return insights.slice(0, 7);
}

/**
 * Computes every dashboard number from the two submitted rating maps.
 * Throws if either person has an invalid/incomplete set of ratings.
 */
export function calculateMatch(ratingsA: RatingMap, ratingsB: RatingMap): MatchResult {
  if (!validateRatings(ratingsA) || !validateRatings(ratingsB)) {
    throw new Error('Both people must rate all 20 items before results can be calculated.');
  }

  const comparisons = buildComparisons(ratingsA, ratingsB);
  const scores = categoryScores(comparisons);

  // Exact matches first, then stronger shared enthusiasm, then name for stability.
  const mostInSync = [...comparisons].sort(
    (a, b) =>
      a.difference - b.difference ||
      b.personA + b.personB - (a.personA + a.personB) ||
      a.name.localeCompare(b.name),
  );

  const biggestSurprises = [...comparisons].sort(
    (a, b) =>
      b.difference - a.difference ||
      b.personA + b.personB - (a.personA + a.personB) ||
      a.name.localeCompare(b.name),
  );

  const sharedFavorites = comparisons
    .filter((item) => item.personA >= 4 && item.personB >= 4)
    .sort((a, b) => Math.min(b.personA, b.personB) - Math.min(a.personA, a.personB));

  const differentPerspectives = comparisons
    .filter((item) => item.difference >= 3)
    .sort((a, b) => b.difference - a.difference);

  const exactMatches = comparisons.filter((item) => item.difference === 0);
  const sortedScores = [...scores].sort((a, b) => b.score - a.score);
  const totalDifference = comparisons.reduce((sum, item) => sum + item.difference, 0);

  return {
    overall: compatibility(ratingsA, ratingsB),
    categories: scores,
    items: comparisons,
    mostInSync: mostInSync.slice(0, 5),
    biggestSurprises: biggestSurprises.slice(0, 5),
    sharedFavorites,
    differentPerspectives,
    insights: makeInsights(
      scores,
      mostInSync,
      biggestSurprises[0],
      sharedFavorites,
      exactMatches,
    ),
    exactMatchCount: exactMatches.length,
    averageDifference: Math.round((totalDifference / TOTAL_ITEMS) * 10) / 10,
    strongestCategory: sortedScores[0],
    weakestCategory: sortedScores[sortedScores.length - 1],
  };
}

/** Used by the bar chart and the report page for per-category average ratings. */
export function categoryRatingData(comparisons: ItemComparison[]) {
  return CATEGORY_ORDER.map((category) => {
    const items = comparisons.filter((item) => item.category === category);
    const categoryItems = questionsByCategory(category);
    return {
      name: CATEGORY_META[category].label,
      personA: mean(items.map((i) => i.personA)),
      personB: mean(items.map((i) => i.personB)),
      count: categoryItems.length,
    };
  });
}
