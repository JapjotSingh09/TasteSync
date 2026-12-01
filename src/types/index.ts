import type { LucideIcon } from 'lucide-react';

export type Category = 'food' | 'movies' | 'places';

export type PersonKey = 'A' | 'B';

export type Screen =
  | 'landing'
  | 'setup'
  | 'invite'
  | 'waiting'
  | 'rating'
  | 'transition'
  | 'calculating'
  | 'dashboard'
  | 'report'
  | 'settings'
  | 'decide';

export type DecisionCategoryId =
  | 'food'
  | 'movies'
  | 'travel'
  | 'games'
  | 'shopping'
  | 'activities'
  | 'music'
  | 'custom';

export interface DecisionOption {
  id: string;
  name: string;
  description: string;
  category: DecisionCategoryId;
  image: string;
  isCustom?: boolean;
}

export interface DecisionCategory {
  id: DecisionCategoryId;
  label: string;
  short: string;
  tagline: string;
  description: string;
  color: string;
  gradient: string;
  accent: 'blue' | 'purple' | 'pink' | 'orange';
}

export interface DecisionParticipant {
  id: string;
  name: string;
  selectedIds: string[];
}

export type DecisionMatchCase = 'partial' | 'no-match' | 'identical';

export interface DecisionComparisonResult {
  matchCase: DecisionMatchCase;
  commonOptions: DecisionOption[];
  eligibleOptions: DecisionOption[];
  participantPicks: { participant: DecisionParticipant; options: DecisionOption[] }[];
  autoSelectedOption: DecisionOption | null;
}

export type DecisionStep =
  | 'category'
  | 'participants'
  | 'select'
  | 'handoff'
  | 'compare'
  | 'result';

export type PersistenceMode = 'local' | 'cloud';

export type NavKey = 'dashboard' | 'history' | 'comparison' | 'report' | 'settings';

export interface RatingItem {
  id: string;
  name: string;
  category: Category;
  description: string;
  icon: LucideIcon;
}

/** itemId -> rating (1..5) */
export type RatingMap = Record<string, number>;

export interface ItemComparison {
  itemId: string;
  name: string;
  category: Category;
  personA: number;
  personB: number;
  difference: number;
}

export interface CategoryScore {
  category: Category;
  label: string;
  score: number;
  averageA: number;
  averageB: number;
  itemCount: number;
}

export interface MatchResult {
  overall: number;
  categories: CategoryScore[];
  items: ItemComparison[];
  mostInSync: ItemComparison[];
  biggestSurprises: ItemComparison[];
  sharedFavorites: ItemComparison[];
  differentPerspectives: ItemComparison[];
  insights: string[];
  exactMatchCount: number;
  averageDifference: number;
  strongestCategory: CategoryScore;
  weakestCategory: CategoryScore;
}

export interface SessionState {
  personA: string;
  personB: string;
  ratingsA: RatingMap;
  ratingsB: RatingMap;
  currentUser: PersonKey;
  currentIndex: number;
  screen: Screen;
  activeNav: NavKey;
  completedA: boolean;
  completedB: boolean;
  results: MatchResult | null;
}

/** Safe, non-sensitive UI state cached in LocalStorage while in cloud mode. */
export interface CloudDraft {
  sessionId: string;
  invitationCode: string;
  participantSlot: PersonKey;
  personA: string;
  personB: string;
  currentIndex: number;
  /** Own ratings only, for offline recovery. Never the other person's answers. */
  ownRatings: RatingMap;
}

/** Shape returned by the `get_comparison_session_state` database function. */
export interface CloudSessionState {
  id: string;
  invitationCode: string;
  status: 'waiting' | 'in_progress' | 'completed';
  personAName: string;
  personBName: string;
  mySlot: PersonKey;
  mySubmitted: boolean;
  otherSubmitted: boolean;
  myCurrentIndex: number;
}
