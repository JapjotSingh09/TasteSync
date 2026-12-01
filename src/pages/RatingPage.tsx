import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { BackgroundGlow } from '../components/BackgroundGlow';
import { Logo } from '../components/Logo';
import { ProgressBar } from '../components/ProgressBar';
import { RatingCard } from '../components/RatingCard';
import { CATEGORY_ICONS, CATEGORY_META, CATEGORY_ORDER, QUESTIONS } from '../data/questions';
import type { PersonKey, RatingMap } from '../types';

interface RatingPageProps {
  personName: string;
  currentUser: PersonKey;
  currentIndex: number;
  ratings: RatingMap;
  onChange: (value: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  onCategoryJump: (index: number) => void;
}

export function RatingPage({
  personName,
  currentUser,
  currentIndex,
  ratings,
  onChange,
  onPrevious,
  onNext,
  onCategoryJump,
}: RatingPageProps) {
  const item = QUESTIONS[currentIndex];
  const answered = Object.keys(ratings).length;

  return (
    <div className="rating-page">
      <BackgroundGlow />
      <header className="rating-page__nav">
        <Logo />
        <div className="rating-page__user">
          <span className={`avatar avatar--${currentUser === 'A' ? 'a' : 'b'}`}>{personName.slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{personName}</strong>
            <span>Person {currentUser} · Private session</span>
          </div>
          <span className="rating-page__lock"><LockKeyhole size={15} /></span>
        </div>
      </header>

      <main className="rating-wrap">
        <div className="rating-wrap__head">
          <div>
            <span className="eyebrow"><ShieldCheck size={14} /> Your answers stay private</span>
            <h1>Rate your <span>taste</span></h1>
            <p>Slide from 1 to 5 for each of the 20 choices. There are no right answers.</p>
          </div>
          <div className="rating-wrap__progress">
            <ProgressBar value={answered} max={QUESTIONS.length} label="Your progress" />
          </div>
        </div>

        <div className="category-tabs" role="group" aria-label="Jump to category">
          {CATEGORY_ORDER.map((category) => {
            const items = QUESTIONS.filter((q) => q.category === category);
            const done = items.filter((q) => ratings[q.id] !== undefined).length;
            const active = item.category === category;
            const Icon = CATEGORY_ICONS[category];
            return (
              <button
                key={category}
                className={`category-tab ${active ? 'is-active' : ''}`}
                style={active ? { borderColor: `${CATEGORY_META[category].color}88` } : undefined}
                onClick={() => {
                  const firstIncomplete = items.findIndex((q) => ratings[q.id] === undefined);
                  const target = firstIncomplete === -1
                    ? QUESTIONS.findIndex((q) => q.id === items[0].id)
                    : QUESTIONS.findIndex((q) => q.id === items[firstIncomplete].id);
                  onCategoryJump(target);
                }}
              >
                {Icon && <Icon size={15} />}
                <span>{CATEGORY_META[category].label}</span>
                <small>{done}/{items.length}</small>
              </button>
            );
          })}
        </div>

        <RatingCard
          key={item.id}
          item={item}
          index={currentIndex}
          total={QUESTIONS.length}
          personName={personName}
          value={ratings[item.id] ?? null}
          onChange={onChange}
          onPrevious={onPrevious}
          onNext={onNext}
        />

        <div className="rating-wrap__footer">
          <div className="rating-dots">
            {QUESTIONS.map((q, index) => (
              <span
                key={q.id}
                className={`rating-dot ${ratings[q.id] !== undefined ? 'is-done' : ''} ${index === currentIndex ? 'is-current' : ''}`}
              />
            ))}
          </div>
          <p>Question {currentIndex + 1} of {QUESTIONS.length} · {CATEGORY_META[item.category].label}</p>
        </div>
      </main>
    </div>
  );
}
