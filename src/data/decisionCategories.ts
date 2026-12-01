import {
  Compass,
  Film,
  Gamepad2,
  MapPin,
  Music,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { DecisionCategory, DecisionCategoryId, DecisionOption } from '../types';
import { buildOptionArtwork, type ArtworkKind } from './optionArtwork';

export const DECISION_CATEGORIES: DecisionCategory[] = [
  {
    id: 'food',
    label: 'Food',
    short: 'FOOD',
    tagline: 'Meals, cravings & takeout',
    description: 'Pizza, Burger, Pasta, Indian food, Noodles, Sushi and more.',
    color: '#24B8FF',
    gradient: 'linear-gradient(135deg, #24B8FF 0%, #8155FF 100%)',
    accent: 'blue',
  },
  {
    id: 'movies',
    label: 'Movies',
    short: 'MOVIES',
    tagline: 'Genres for tonight’s watch',
    description: 'Action, Comedy, Horror, Romance, Thriller, Sci-Fi and Animated.',
    color: '#F04486',
    gradient: 'linear-gradient(135deg, #F04486 0%, #8155FF 100%)',
    accent: 'pink',
  },
  {
    id: 'travel',
    label: 'Travel',
    short: 'TRAVEL',
    tagline: 'Weekends & dream getaways',
    description: 'Mountains, Beaches, Cities, Tourist destinations, Forests and Road Trips.',
    color: '#FF8547',
    gradient: 'linear-gradient(135deg, #FF8547 0%, #F04486 100%)',
    accent: 'orange',
  },
  {
    id: 'games',
    label: 'Games',
    short: 'GAMES',
    tagline: 'Play night & friendly rivalry',
    description: 'Indoor games, Outdoor games, Video games, Trivia, Puzzles and Arcade.',
    color: '#8155FF',
    gradient: 'linear-gradient(135deg, #8155FF 0%, #24B8FF 100%)',
    accent: 'purple',
  },
  {
    id: 'shopping',
    label: 'Shopping',
    short: 'SHOPPING',
    tagline: 'Style, gear & wishlist picks',
    description: 'Clothes, Shoes, Accessories, Gadgets, Books and Home Decor.',
    color: '#F04486',
    gradient: 'linear-gradient(135deg, #F04486 0%, #FF8547 100%)',
    accent: 'pink',
  },
  {
    id: 'activities',
    label: 'Activities',
    short: 'ACTIVITIES',
    tagline: 'Things to do together',
    description: 'Picnic, Bowling, Movies, Outings, Karaoke and Museum visits.',
    color: '#38E0A4',
    gradient: 'linear-gradient(135deg, #38E0A4 0%, #24B8FF 100%)',
    accent: 'blue',
  },
  {
    id: 'music',
    label: 'Music',
    short: 'MUSIC',
    tagline: 'Playlists & mood genres',
    description: 'Pop, Rock, Hip-Hop, Lo-Fi & Chill, Indie, Electronic and Classical.',
    color: '#8155FF',
    gradient: 'linear-gradient(135deg, #8155FF 0%, #F04486 100%)',
    accent: 'purple',
  },
  {
    id: 'custom',
    label: 'Custom Decision',
    short: 'CUSTOM',
    tagline: 'Create your own choices',
    description: 'Enter any custom options — restaurants, dates, chores, or anything else.',
    color: '#24B8FF',
    gradient: 'linear-gradient(135deg, #24B8FF 0%, #38E0A4 100%)',
    accent: 'orange',
  },
];

export const DECISION_CATEGORY_ICONS: Record<DecisionCategoryId, LucideIcon> = {
  food: UtensilsCrossed,
  movies: Film,
  travel: MapPin,
  games: Gamepad2,
  shopping: ShoppingBag,
  activities: Compass,
  music: Music,
  custom: Sparkles,
};

function makeOption(
  id: string,
  name: string,
  category: DecisionCategoryId,
  description: string,
  kind: ArtworkKind,
): DecisionOption {
  return {
    id,
    name,
    category,
    description,
    image: buildOptionArtwork(category, kind),
  };
}

export const DECISION_OPTIONS: DecisionOption[] = [
  // Food
  makeOption('food-pizza', 'Pizza', 'food', 'Wood-fired crust, melted mozzarella and bold toppings.', 'pizza'),
  makeOption('food-burger', 'Burger', 'food', 'Flame-grilled patty stacked with crisp greens and house sauce.', 'burger'),
  makeOption('food-pasta', 'Pasta', 'food', 'Al dente ribbons tossed in rich garlic, herb or creamy tomato sauce.', 'pasta'),
  makeOption('food-noodles', 'Noodles', 'food', 'Wok-tossed noodles with savoury glaze and crunchy veggies.', 'noodles'),
  makeOption('food-sandwich', 'Sandwich', 'food', 'Toasted artisan bread layered with fresh fillings and melted cheese.', 'sandwich'),
  makeOption('food-indian', 'Indian Food', 'food', 'Aromatic spiced curries, warm naan and fragrant basmati rice.', 'indian'),
  makeOption('food-sushi', 'Sushi', 'food', 'Fresh-rolled maki and nigiri served with ginger and soy.', 'sushi'),
  makeOption('food-ice-cream', 'Ice Cream', 'food', 'Cold, creamy scoops with swirls of chocolate, caramel or fruit.', 'ice-cream'),
  makeOption('food-coffee', 'Coffee & Bakery', 'food', 'Artisan espresso, warm pastries and a relaxed cafe vibe.', 'coffee'),

  // Movies
  makeOption('movies-action', 'Action', 'movies', 'High-stakes chases, stunts and nonstop big-screen adrenaline.', 'action'),
  makeOption('movies-comedy', 'Comedy', 'movies', 'Smart laughs, feel-good chaos and quotable moments.', 'comedy'),
  makeOption('movies-horror', 'Horror', 'movies', 'Spine-tingling suspense, eerie twists and late-night thrills.', 'horror'),
  makeOption('movies-romance', 'Romance', 'movies', 'Heartfelt chemistry, grand gestures and warm storytelling.', 'romance'),
  makeOption('movies-thriller', 'Thriller', 'movies', 'Tightly wound mysteries, sharp turns and edge-of-seat tension.', 'thriller'),
  makeOption('movies-scifi', 'Sci-Fi', 'movies', 'Futuristic worlds, space odysseys and mind-bending concepts.', 'scifi'),
  makeOption('movies-animated', 'Animated', 'movies', 'Vibrant handcrafted worlds full of charm for any mood.', 'animated'),

  // Travel
  makeOption('travel-mountains', 'Mountains', 'travel', 'Crisp alpine air, scenic trails and panoramic ridge views.', 'mountains'),
  makeOption('travel-beaches', 'Beaches', 'travel', 'Golden sand, ocean waves and unhurried sunset walks.', 'beaches'),
  makeOption('travel-cities', 'Cities', 'travel', 'Neon skylines, street markets, cafes and late-night energy.', 'cities'),
  makeOption('travel-tourist', 'Tourist Destinations', 'travel', 'Iconic landmarks, heritage sites and bucket-list spots.', 'landmarks'),
  makeOption('travel-forests', 'Forests', 'travel', 'Quiet woodland cabins, shaded paths and starry skies.', 'forests'),
  makeOption('travel-roadtrip', 'Road Trip', 'travel', 'Open highways, spontaneous pit stops and curated playlists.', 'roadtrip'),

  // Games
  makeOption('games-indoor', 'Indoor Games', 'games', 'Board games, strategy cards, chess and tabletop classics.', 'indoor-games'),
  makeOption('games-outdoor', 'Outdoor Games', 'games', 'Badminton, basketball, frisbee or active lawn games.', 'outdoor-games'),
  makeOption('games-video', 'Video Games', 'games', 'Co-op console adventures, racing or competitive multiplayer.', 'video-games'),
  makeOption('games-party', 'Party & Trivia', 'games', 'Fast-paced charades, trivia battles and group laughs.', 'party-games'),
  makeOption('games-puzzle', 'Escape & Puzzle', 'games', 'Brain-teasing riddles, mystery boxes and timed challenges.', 'puzzle'),
  makeOption('games-arcade', 'Arcade Night', 'games', 'Retro cabinets, air hockey, skee-ball and high-score chases.', 'arcade'),

  // Shopping
  makeOption('shopping-clothes', 'Clothes', 'shopping', 'Everyday essentials, seasonal layers and statement outfits.', 'clothes'),
  makeOption('shopping-shoes', 'Shoes', 'shopping', 'Clean sneakers, boots or comfortable everyday pairs.', 'shoes'),
  makeOption('shopping-accessories', 'Accessories', 'shopping', 'Watches, bags, sunglasses and finishing touches.', 'accessories'),
  makeOption('shopping-gadgets', 'Tech & Gadgets', 'shopping', 'Smart accessories, headphones and clever everyday gear.', 'gadgets'),
  makeOption('shopping-books', 'Books & Stationery', 'shopping', 'Hardcovers, journals, art prints and desk finds.', 'books'),
  makeOption('shopping-home', 'Home & Decor', 'shopping', 'Ambient lighting, ceramics, throws and cozy accents.', 'home'),

  // Activities
  makeOption('activities-picnic', 'Picnic', 'activities', 'Packed snacks, a blanket on the grass and golden-hour chill.', 'picnic'),
  makeOption('activities-bowling', 'Bowling', 'activities', 'Friendly frame-by-frame rivalry under neon alley lights.', 'bowling'),
  makeOption('activities-movies', 'Movies', 'activities', 'Grabbing popcorn and sinking into a great film together.', 'action'),
  makeOption('activities-outings', 'Outings', 'activities', 'Spontaneous cafe hopping, city strolls and local discoveries.', 'outing'),
  makeOption('activities-karaoke', 'Karaoke', 'activities', 'Belting favourite anthems with zero judgement and full energy.', 'karaoke'),
  makeOption('activities-museum', 'Museum & Art', 'activities', 'Exploring galleries, interactive exhibits and quiet inspiration.', 'museum'),

  // Music
  makeOption('music-pop', 'Pop', 'music', 'Upbeat hooks, sing-along choruses and polished production.', 'pop'),
  makeOption('music-rock', 'Rock', 'music', 'Driving guitars, live drum energy and timeless anthems.', 'rock'),
  makeOption('music-hiphop', 'Hip-Hop', 'music', 'Sharp beats, rhythmic flow and bass-heavy grooves.', 'hiphop'),
  makeOption('music-lofi', 'Lo-Fi & Chill', 'music', 'Warm mellow instrumentals made for relaxing or focusing.', 'lofi'),
  makeOption('music-indie', 'Indie', 'music', 'Dreamy synths, acoustic textures and hidden-gem artists.', 'indie'),
  makeOption('music-electronic', 'Electronic', 'music', 'Pulsing synth lines, festival drops and late-night grooves.', 'electronic'),
  makeOption('music-classical', 'Classical & Jazz', 'music', 'Expressive strings, brass improvisation and timeless calm.', 'classical'),
];

export function getCategoryMeta(categoryId: DecisionCategoryId): DecisionCategory {
  return DECISION_CATEGORIES.find((cat) => cat.id === categoryId) ?? DECISION_CATEGORIES[0];
}

export function getOptionsForCategory(
  categoryId: DecisionCategoryId,
  customOptions: DecisionOption[] = [],
): DecisionOption[] {
  const builtIn = DECISION_OPTIONS.filter((opt) => opt.category === categoryId);
  const custom = customOptions.filter((opt) => opt.category === categoryId);
  return [...builtIn, ...custom];
}

export function createCustomDecisionOption(
  name: string,
  category: DecisionCategoryId,
  description?: string,
  idSuffix?: string,
): DecisionOption {
  const trimmed = name.trim();
  const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'option';
  const suffix = idSuffix ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: `custom-${category}-${slug}-${suffix}`,
    name: trimmed,
    description: description?.trim() || 'Custom option added for this group decision.',
    category,
    image: buildOptionArtwork(category, 'custom'),
    isCustom: true,
  };
}
