import {
  ArrowRight,
  Compass,
  Disc3,
  HeartHandshake,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { BackgroundGlow } from '../components/BackgroundGlow';
import { CategoryCard } from '../components/CategoryCard';
import { Hero } from '../components/Hero';
import { Navbar } from '../components/Navbar';
import { DECISION_CATEGORIES, DECISION_CATEGORY_ICONS } from '../data/decisionCategories';
import type { DecisionCategoryId } from '../types';

interface LandingPageProps {
  onStart: () => void;
  onStartDecision?: (category?: DecisionCategoryId) => void;
  onJoin?: () => void;
}

const FEATURES = [
  {
    icon: HeartHandshake,
    title: 'Discover Your Match',
    description: 'See a real compatibility score built from the exact ratings you both give.',
    accent: 'blue' as const,
    meta: 'Overall + category scores',
  },
  {
    icon: Sparkles,
    title: 'Find Your Shared Favorites',
    description: 'Spot the choices you both love and the ones you agree on completely.',
    accent: 'purple' as const,
    meta: 'Most in sync',
  },
  {
    icon: Search,
    title: 'Uncover Your Biggest Surprises',
    description: 'Reveal where your opinions drift apart — and who rated what higher.',
    accent: 'pink' as const,
    meta: 'Difference analysis',
  },
];

const STEPS = [
  { number: '01', icon: Users, title: 'Enter two names', text: 'Add the two people taking the taste test. Each gets their own private session.' },
  { number: '02', icon: Compass, title: 'Rate 20 things', text: 'Food, movies and places. Slide from 1 to 5 for each of the 20 curated choices.' },
  { number: '03', icon: Sparkles, title: 'Discover your compatibility', text: 'Unlock a full analytics dashboard with charts, insights and a detailed report.' },
];

export function LandingPage({ onStart, onStartDecision, onJoin }: LandingPageProps) {
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="landing">
      <BackgroundGlow variant="landing" />
      <Navbar onStart={onStart} />
      <main>
        <Hero
          onStart={onStart}
          onExplore={() => scrollTo('features')}
          onStartDecision={onStartDecision ? () => onStartDecision() : undefined}
          onJoin={onJoin}
          cloud={Boolean(onJoin)}
        />

        <section className="landing-section" id="features">
          <div className="section-heading">
            <span className="eyebrow"><Sparkles size={14} /> What you unlock</span>
            <h2>One test. A whole new perspective.</h2>
            <p>TasteSync turns 40 simple ratings into a clear picture of how two people connect.</p>
          </div>
          <div className="feature-grid">
            {FEATURES.map((feature) => (
              <CategoryCard
                key={feature.title}
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
                accent={feature.accent}
                meta={feature.meta}
                onClick={onStart}
              />
            ))}
          </div>
        </section>

        {onStartDecision && (
          <section className="landing-section" id="decide-together">
            <div className="section-heading">
              <span className="eyebrow"><Disc3 size={14} /> Decide everything together</span>
              <h2>Pick a category. Spin or match in seconds.</h2>
              <p>
                Can’t agree on dinner, movies, travel or weekend plans? Choose a category below — common
                picks match instantly, and split votes launch the smart decision wheel.
              </p>
            </div>
            <div className="decide-category-grid">
              {DECISION_CATEGORIES.map((category) => (
                <CategoryCard
                  key={category.id}
                  icon={DECISION_CATEGORY_ICONS[category.id]}
                  title={category.label}
                  description={category.description}
                  accent={category.accent}
                  meta={category.tagline}
                  onClick={() => onStartDecision(category.id)}
                />
              ))}
            </div>
          </section>
        )}

        <section className="landing-section" id="how-it-works">
          <div className="section-heading">
            <span className="eyebrow"><Compass size={14} /> The process</span>
            <h2>How it works</h2>
            <p>Three quick steps from introductions to your compatibility report.</p>
          </div>
          <div className="steps-grid">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div className="step-card panel" key={step.number}>
                  <span className="step-card__number">{step.number}</span>
                  <span className="step-card__icon"><Icon size={22} /></span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="landing-cta panel">
          <div>
            <h2>Ready to find your common ground?</h2>
            <p>20 choices. Two independent sessions. One reveal.</p>
          </div>
          <button className="btn btn--primary btn--lg" onClick={onStart}>
            Start Your Comparison <ArrowRight size={19} />
          </button>
        </section>
      </main>
      <footer className="landing-footer">
        <span>TasteSync</span>
        <p>Built for PS06 – Taste Test · Your ratings stay on this device.</p>
      </footer>
    </div>
  );
}
