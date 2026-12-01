import {
  Building,
  Clapperboard,
  Coffee,
  Compass,
  Fish,
  Flame,
  Ghost,
  Hamburger,
  Heart,
  IceCreamCone,
  Landmark,
  Mountain,
  PartyPopper,
  Pizza,
  Rocket,
  Soup,
  Sparkles,
  Tent,
  Trees,
  UtensilsCrossed,
  WavesHorizontal,
  Zap,
} from 'lucide-react';
import type { Category, RatingItem } from '../types';

export const CATEGORY_META: Record<
  Category,
  { label: string; short: string; color: string; gradient: string; description: string }
> = {
  food: {
    label: 'Food',
    short: 'FOOD',
    color: '#8155FF',
    gradient: 'linear-gradient(135deg, #8155FF 0%, #24B8FF 100%)',
    description: '7 flavourful favourites',
  },
  movies: {
    label: 'Movies',
    short: 'MOVIES',
    color: '#F04486',
    gradient: 'linear-gradient(135deg, #F04486 0%, #8155FF 100%)',
    description: '7 genres to judge',
  },
  places: {
    label: 'Places',
    short: 'PLACES',
    color: '#FF8547',
    gradient: 'linear-gradient(135deg, #FF8547 0%, #F04486 100%)',
    description: '6 dream destinations',
  },
};

export const RATING_LABELS: Record<number, string> = {
  1: 'Strongly Dislike',
  2: 'Dislike',
  3: 'Neutral',
  4: 'Like',
  5: 'Love It',
};

/** The 20 fixed PS06 taste-test items. Order is part of the spec. */
export const QUESTIONS: RatingItem[] = [
  {
    id: 'food-pizza',
    name: 'Pizza',
    category: 'food',
    description: 'Cheesy slices, crispy crust and your favourite toppings.',
    icon: Pizza,
  },
  {
    id: 'food-burger',
    name: 'Burger',
    category: 'food',
    description: 'A juicy patty stacked between two soft buns.',
    icon: Hamburger,
  },
  {
    id: 'food-sushi',
    name: 'Sushi',
    category: 'food',
    description: 'Fresh fish, seasoned rice and delicate flavours.',
    icon: Fish,
  },
  {
    id: 'food-pasta',
    name: 'Pasta',
    category: 'food',
    description: 'Comforting noodles with a sauce worth savouring.',
    icon: UtensilsCrossed,
  },
  {
    id: 'food-ice-cream',
    name: 'Ice Cream',
    category: 'food',
    description: 'A cold, creamy scoop of pure happiness.',
    icon: IceCreamCone,
  },
  {
    id: 'food-coffee',
    name: 'Coffee',
    category: 'food',
    description: 'That essential morning ritual in a cup.',
    icon: Coffee,
  },
  {
    id: 'food-indian',
    name: 'Indian Food',
    category: 'food',
    description: 'Bold spices, rich curries and aromatic rice.',
    icon: Soup,
  },
  {
    id: 'movies-action',
    name: 'Action Movies',
    category: 'movies',
    description: 'High-octane chases, stunts and adrenaline.',
    icon: Zap,
  },
  {
    id: 'movies-comedy',
    name: 'Comedy Movies',
    category: 'movies',
    description: 'Films that make you laugh out loud.',
    icon: PartyPopper,
  },
  {
    id: 'movies-horror',
    name: 'Horror Movies',
    category: 'movies',
    description: 'Creepy thrills, jump scares and late-night dread.',
    icon: Ghost,
  },
  {
    id: 'movies-scifi',
    name: 'Sci-Fi Movies',
    category: 'movies',
    description: 'Imagined futures, space and mind-bending ideas.',
    icon: Rocket,
  },
  {
    id: 'movies-romance',
    name: 'Romantic Movies',
    category: 'movies',
    description: 'Love stories, grand gestures and butterfly moments.',
    icon: Heart,
  },
  {
    id: 'movies-thrillers',
    name: 'Thrillers',
    category: 'movies',
    description: 'Tense plots, twists and edge-of-seat suspense.',
    icon: Clapperboard,
  },
  {
    id: 'movies-animated',
    name: 'Animated Movies',
    category: 'movies',
    description: 'Colourful worlds brought to life frame by frame.',
    icon: Sparkles,
  },
  {
    id: 'places-mountains',
    name: 'Mountains',
    category: 'places',
    description: 'Crisp air, tall peaks and endless trails.',
    icon: Mountain,
  },
  {
    id: 'places-beaches',
    name: 'Beaches',
    category: 'places',
    description: 'Sun, sand, waves and a slower pace of life.',
    icon: WavesHorizontal,
  },
  {
    id: 'places-city',
    name: 'City Life',
    category: 'places',
    description: 'Bright lights, busy streets and endless energy.',
    icon: Building,
  },
  {
    id: 'places-forests',
    name: 'Forests',
    category: 'places',
    description: 'Quiet green escapes beneath a canopy of trees.',
    icon: Trees,
  },
  {
    id: 'places-historical',
    name: 'Historical Places',
    category: 'places',
    description: 'Old towns, monuments and stories from the past.',
    icon: Landmark,
  },
  {
    id: 'places-adventure',
    name: 'Adventure Destinations',
    category: 'places',
    description: 'Somewhere new, wild and just a little bit daring.',
    icon: Compass,
  },
];

export const QUESTION_IDS = QUESTIONS.map((q) => q.id);

export const CATEGORY_ORDER: Category[] = ['food', 'movies', 'places'];

export const CATEGORY_ICONS: Record<Category, typeof Flame> = {
  food: Flame,
  movies: Clapperboard,
  places: Tent,
};

export function questionsByCategory(category: Category): RatingItem[] {
  return QUESTIONS.filter((item) => item.category === category);
}
