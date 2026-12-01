import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleCheck,
  Disc3,
  LockKeyhole,
  Plus,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BackgroundGlow } from '../components/BackgroundGlow';
import { CelebrationBurst } from '../components/CelebrationBurst';
import { DecisionWheel } from '../components/DecisionWheel';
import { Logo } from '../components/Logo';
import {
  createCustomDecisionOption,
  DECISION_CATEGORIES,
  DECISION_CATEGORY_ICONS,
  getCategoryMeta,
  getOptionsForCategory,
} from '../data/decisionCategories';
import type {
  DecisionCategoryId,
  DecisionComparisonResult,
  DecisionOption,
  DecisionParticipant,
  DecisionStep,
} from '../types';
import { evaluateDecision, pickRandomOption, validateParticipants } from '../utils/decideMatch';
import { playCelebrationChime } from '../utils/sound';

interface DecidePageProps {
  initialCategory?: DecisionCategoryId | null;
  onBackHome: () => void;
}

const STEP_LABELS: { key: DecisionStep | 'select'; label: string }[] = [
  { key: 'category', label: 'Category' },
  { key: 'participants', label: 'Participants' },
  { key: 'select', label: 'Options' },
  { key: 'compare', label: 'Compare' },
  { key: 'result', label: 'Decision' },
];

function stepIndexFor(step: DecisionStep): number {
  if (step === 'category') return 0;
  if (step === 'participants') return 1;
  if (step === 'select' || step === 'handoff') return 2;
  if (step === 'compare') return 3;
  return 4;
}

export function DecidePage({ initialCategory = null, onBackHome }: DecidePageProps) {
  const [step, setStep] = useState<DecisionStep>(initialCategory ? 'participants' : 'category');
  const [categoryId, setCategoryId] = useState<DecisionCategoryId>(initialCategory ?? 'food');
  const [participantNames, setParticipantNames] = useState<string[]>(['', '']);
  const [participants, setParticipants] = useState<DecisionParticipant[]>([]);
  const [activeParticipantIndex, setActiveParticipantIndex] = useState(0);

  const [customOptions, setCustomOptions] = useState<DecisionOption[]>([]);
  const [customName, setCustomName] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [formError, setFormError] = useState('');

  const [comparison, setComparison] = useState<DecisionComparisonResult | null>(null);
  const [confirmedMatchId, setConfirmedMatchId] = useState<string | null>(null);
  const [useWheelForPartial, setUseWheelForPartial] = useState(false);
  const [finalOption, setFinalOption] = useState<DecisionOption | null>(null);
  const [resultSource, setResultSource] = useState<'partial' | 'wheel' | 'identical'>('partial');
  const [soundEnabled, setSoundEnabled] = useState(true);

  const category = getCategoryMeta(categoryId);
  const CategoryIcon = DECISION_CATEGORY_ICONS[categoryId];

  const categoryOptions = useMemo(
    () => getOptionsForCategory(categoryId, customOptions),
    [categoryId, customOptions],
  );

  const activeParticipant = participants[activeParticipantIndex];
  const activeStepIndex = stepIndexFor(step);

  const handleSelectCategory = (id: DecisionCategoryId) => {
    setCategoryId(id);
    setFormError('');
    setStep('participants');
  };

  const handleAddParticipantSlot = () => {
    if (participantNames.length >= 8) return;
    setParticipantNames((prev) => [...prev, '']);
    setFormError('');
  };

  const handleRemoveParticipantSlot = (index: number) => {
    if (participantNames.length <= 2) return;
    setParticipantNames((prev) => prev.filter((_, i) => i !== index));
    setFormError('');
  };

  const handleParticipantNameChange = (index: number, value: string) => {
    setParticipantNames((prev) => prev.map((name, i) => (i === index ? value : name)));
    setFormError('');
  };

  const handleParticipantsSubmit = (event: FormEvent) => {
    event.preventDefault();
    const error = validateParticipants(participantNames);
    if (error) {
      setFormError(error);
      return;
    }
    const nextParticipants: DecisionParticipant[] = participantNames.map((name, index) => ({
      id: `p-${index + 1}`,
      name: name.trim(),
      selectedIds: [],
    }));
    setParticipants(nextParticipants);
    setActiveParticipantIndex(0);
    setComparison(null);
    setFinalOption(null);
    setConfirmedMatchId(null);
    setUseWheelForPartial(false);
    setFormError('');
    setStep('select');
  };

  const toggleOption = (optionId: string) => {
    if (!activeParticipant) return;
    setFormError('');
    setParticipants((prev) =>
      prev.map((participant, idx) => {
        if (idx !== activeParticipantIndex) return participant;
        const exists = participant.selectedIds.includes(optionId);
        return {
          ...participant,
          selectedIds: exists
            ? participant.selectedIds.filter((id) => id !== optionId)
            : [...participant.selectedIds, optionId],
        };
      }),
    );
  };

  const handleAddCustomOption = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) {
      setFormError('Enter an option name before adding.');
      return;
    }
    if (trimmed.length < 2) {
      setFormError('Option name must be at least 2 characters.');
      return;
    }
    const duplicate = categoryOptions.some(
      (opt) => opt.name.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      setFormError(`"${trimmed}" is already in the list.`);
      return;
    }

    const created = createCustomDecisionOption(trimmed, categoryId, customDesc);
    setCustomOptions((prev) => [...prev, created]);
    if (activeParticipant) {
      setParticipants((prev) =>
        prev.map((participant, idx) =>
          idx === activeParticipantIndex
            ? { ...participant, selectedIds: [...participant.selectedIds, created.id] }
            : participant,
        ),
      );
    }
    setCustomName('');
    setCustomDesc('');
    setFormError('');
  };

  const handleRemoveCustomOption = (optionId: string) => {
    setCustomOptions((prev) => prev.filter((opt) => opt.id !== optionId));
    setParticipants((prev) =>
      prev.map((participant) => ({
        ...participant,
        selectedIds: participant.selectedIds.filter((id) => id !== optionId),
      })),
    );
  };

  const handleSelectAll = () => {
    if (!activeParticipant) return;
    setFormError('');
    setParticipants((prev) =>
      prev.map((participant, idx) =>
        idx === activeParticipantIndex
          ? { ...participant, selectedIds: categoryOptions.map((o) => o.id) }
          : participant,
      ),
    );
  };

  const handleClearSelections = () => {
    if (!activeParticipant) return;
    setParticipants((prev) =>
      prev.map((participant, idx) =>
        idx === activeParticipantIndex ? { ...participant, selectedIds: [] } : participant,
      ),
    );
  };

  const handleSubmitParticipantPicks = () => {
    if (!activeParticipant) return;
    if (activeParticipant.selectedIds.length === 0) {
      setFormError(`Select at least one option for ${activeParticipant.name} to continue.`);
      return;
    }
    setFormError('');

    if (activeParticipantIndex < participants.length - 1) {
      setStep('handoff');
      return;
    }

    try {
      const evaluated = evaluateDecision(participants, categoryOptions);
      setComparison(evaluated);
      setUseWheelForPartial(false);

      if (evaluated.matchCase === 'identical' && evaluated.autoSelectedOption) {
        setFinalOption(evaluated.autoSelectedOption);
        setResultSource('identical');
        if (soundEnabled) playCelebrationChime();
        setStep('result');
        return;
      }

      if (evaluated.matchCase === 'partial') {
        setConfirmedMatchId(
          evaluated.commonOptions.length === 1 ? evaluated.commonOptions[0].id : null,
        );
      }
      setStep('compare');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to compare selections.');
    }
  };

  const handleConfirmPartialChoice = () => {
    if (!comparison || !confirmedMatchId) {
      setFormError('Choose one of the common matches to confirm your final decision.');
      return;
    }
    const chosen = comparison.commonOptions.find((opt) => opt.id === confirmedMatchId);
    if (!chosen) return;
    setFinalOption(chosen);
    setResultSource('partial');
    if (soundEnabled) playCelebrationChime();
    setStep('result');
  };

  const handleWheelConfirm = (winner: DecisionOption) => {
    setFinalOption(winner);
    setResultSource('wheel');
    setStep('result');
  };

  const handleRerollIdentical = () => {
    if (!comparison || comparison.commonOptions.length === 0) return;
    const pool =
      comparison.commonOptions.length > 1 && finalOption
        ? comparison.commonOptions.filter((opt) => opt.id !== finalOption.id)
        : comparison.commonOptions;
    const nextWinner = pickRandomOption(pool);
    setFinalOption(nextWinner);
    if (soundEnabled) playCelebrationChime();
  };

  const handleNewDecision = () => {
    setParticipants([]);
    setActiveParticipantIndex(0);
    setComparison(null);
    setFinalOption(null);
    setConfirmedMatchId(null);
    setUseWheelForPartial(false);
    setFormError('');
    setStep('category');
  };

  const selectedSet = new Set(activeParticipant?.selectedIds ?? []);

  return (
    <div className="auth-page decide-page">
      <BackgroundGlow />
      <header className="auth-page__nav">
        <Logo />
        <div className="decide-nav__actions">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-label={soundEnabled ? 'Mute decision sounds' : 'Enable decision sounds'}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            <span className="hide-xs">{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onBackHome}>
            <ArrowLeft size={15} /> Home
          </button>
        </div>
      </header>

      <main className="decide-wrap">
        <div className="decide-stepper" aria-label="Decision workflow steps">
          {STEP_LABELS.map((item, idx) => {
            const stateClass =
              idx === activeStepIndex ? 'is-active' : idx < activeStepIndex ? 'is-done' : '';
            return (
              <div className={`decide-stepper__item ${stateClass}`} key={item.key}>
                <span>{idx < activeStepIndex ? <Check size={12} /> : idx + 1}</span>
                <small>{item.label}</small>
              </div>
            );
          })}
        </div>

        {/* STEP 1: CHOOSE CATEGORY */}
        {step === 'category' && (
          <section className="decide-section">
            <div className="setup-intro">
              <span className="eyebrow"><Sparkles size={14} /> Decide everything together</span>
              <h1>Choose a <span>decision category</span></h1>
              <p>
                Pick what you are deciding on today. Every group gets common-choice detection, a smart
                spinning decision wheel and custom options.
              </p>
            </div>

            <div className="decide-category-grid">
              {DECISION_CATEGORIES.map((cat) => {
                const Icon = DECISION_CATEGORY_ICONS[cat.id];
                const optionCount = getOptionsForCategory(cat.id, customOptions).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`panel feature-card feature-card--interactive decide-cat-card ${
                      categoryId === cat.id ? 'is-selected' : ''
                    }`}
                    onClick={() => handleSelectCategory(cat.id)}
                  >
                    <div className={`feature-card__icon feature-card__icon--${cat.accent}`}>
                      <Icon size={24} />
                    </div>
                    <h3>{cat.label}</h3>
                    <p>{cat.description}</p>
                    <span className="feature-card__meta">
                      {cat.id === 'custom' ? 'Build your own list' : `${optionCount} built-in options`}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* STEP 2: ADD PARTICIPANTS */}
        {step === 'participants' && (
          <section className="setup-wrap decide-participants-wrap">
            <div className="setup-intro">
              <span className="eyebrow">
                <CategoryIcon size={14} /> {category.label} · Step 2 of 5
              </span>
              <h1>Who is <span>deciding together?</span></h1>
              <p>
                Add two or more people. Each participant picks their favourite options privately, then
                TasteSync finds your best outcome.
              </p>
            </div>

            <form className="panel setup-card" onSubmit={handleParticipantsSubmit} noValidate>
              <div className="decide-participants-head">
                <span className="category-pill" style={{ color: category.color, borderColor: `${category.color}55`, background: `${category.color}18` }}>
                  <CategoryIcon size={14} /> {category.label}
                </span>
                <button
                  type="button"
                  className="setup-link decide-change-cat"
                  onClick={() => { setFormError(''); setStep('category'); }}
                >
                  Change category
                </button>
              </div>

              <div className="decide-participants-grid">
                {participantNames.map((name, index) => (
                  <div className="name-field" key={index}>
                    <div className="decide-participant-label">
                      <span className="name-field__title">
                        <i className={`name-field__badge ${index % 2 === 0 ? 'badge-a' : 'badge-b'}`}>
                          {String.fromCharCode(65 + index)}
                        </i>
                        Participant {index + 1}
                      </span>
                      {participantNames.length > 2 && (
                        <button
                          type="button"
                          className="decide-remove-btn"
                          onClick={() => handleRemoveParticipantSlot(index)}
                          aria-label={`Remove Participant ${index + 1}`}
                        >
                          <Trash2 size={14} /> Remove
                        </button>
                      )}
                    </div>
                    <div className="name-field__input">
                      <Users size={17} />
                      <input
                        value={name}
                        onChange={(e) => handleParticipantNameChange(index, e.target.value)}
                        placeholder={index === 0 ? 'e.g. Alex' : index === 1 ? 'e.g. Sam' : `e.g. Participant ${index + 1}`}
                        maxLength={24}
                        autoComplete="off"
                      />
                      <span className="name-field__initial">
                        {name.trim().slice(0, 1).toUpperCase() || '?'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {participantNames.length < 8 && (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm decide-add-person"
                  onClick={handleAddParticipantSlot}
                >
                  <Plus size={15} /> Add Another Participant ({participantNames.length}/8)
                </button>
              )}

              {formError && <p className="form-error" role="alert">{formError}</p>}

              <div className="setup-card__footer">
                <p><ShieldCheck size={15} /> Each participant chooses independently without seeing others’ picks.</p>
                <button className="btn btn--primary btn--lg" type="submit">
                  Start Selecting Options <ArrowRight size={18} />
                </button>
              </div>
            </form>
          </section>
        )}

        {/* STEP 3: SELECT OPTIONS */}
        {step === 'select' && activeParticipant && (
          <section className="decide-select-wrap">
            <div className="rating-wrap__head">
              <div>
                <span className="eyebrow">
                  <LockKeyhole size={14} /> {category.label} · Participant {activeParticipantIndex + 1} of {participants.length}
                </span>
                <h1>
                  Choose your picks, <span>{activeParticipant.name}</span>
                </h1>
                <p>
                  Select one or more options you’d be happy with. Your selections stay hidden until everyone submits.
                </p>
              </div>

              <div className="rating-page__user">
                <span className={`avatar ${activeParticipantIndex % 2 === 0 ? 'avatar--a' : 'avatar--b'}`}>
                  {activeParticipant.name.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <strong>{activeParticipant.name}</strong>
                  <span>{selectedSet.size} selected</span>
                </div>
              </div>
            </div>

            {/* Custom option composer */}
            <form className="panel custom-option-bar" onSubmit={handleAddCustomOption} noValidate>
              <div className="custom-option-bar__head">
                <strong>
                  <Plus size={15} />
                  {categoryId === 'custom'
                    ? 'Add custom options for your group'
                    : `Add a custom ${category.label.toLowerCase()} option`}
                </strong>
                <span>Options added here become available for all participants</span>
              </div>
              <div className="custom-option-bar__fields">
                <div className="name-field__input">
                  <Sparkles size={16} />
                  <input
                    value={customName}
                    onChange={(e) => { setCustomName(e.target.value); setFormError(''); }}
                    placeholder={
                      categoryId === 'custom'
                        ? 'Enter option (e.g. Bowling Night, Thai Takeout)'
                        : `Add another ${category.label.toLowerCase()} option...`
                    }
                    maxLength={40}
                  />
                </div>
                <div className="name-field__input">
                  <input
                    value={customDesc}
                    onChange={(e) => setCustomDesc(e.target.value)}
                    placeholder="Short description (optional)"
                    maxLength={80}
                  />
                </div>
                <button type="submit" className="btn btn--primary">
                  <Plus size={16} /> Add Option
                </button>
              </div>
            </form>

            {categoryOptions.length === 0 ? (
              <div className="panel decide-empty">
                <Sparkles size={32} />
                <h3>No custom options added yet</h3>
                <p>Use the form above to add at least two options so everyone can choose their favourites.</p>
              </div>
            ) : (
              <>
                <div className="decide-toolbar">
                  <span className="decide-toolbar__count">
                    <strong>{selectedSet.size}</strong> of {categoryOptions.length} options selected
                  </span>
                  <div className="decide-toolbar__btns">
                    <button type="button" className="btn btn--ghost btn--sm" onClick={handleSelectAll}>
                      Select All
                    </button>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={handleClearSelections}>
                      Clear
                    </button>
                  </div>
                </div>

                <div className="decide-options-grid">
                  {categoryOptions.map((option) => {
                    const isSelected = selectedSet.has(option.id);
                    return (
                      <div
                        key={option.id}
                        className={`panel decide-option-card ${isSelected ? 'is-selected' : ''}`}
                      >
                        <button
                          type="button"
                          className="decide-option-card__btn"
                          onClick={() => toggleOption(option.id)}
                          aria-pressed={isSelected}
                        >
                          <div className="decide-option-card__img">
                            <img src={option.image} alt={option.name} />
                            <span className={`decide-option-card__check ${isSelected ? 'is-checked' : ''}`}>
                              <CircleCheck size={18} />
                            </span>
                          </div>
                          <div className="decide-option-card__body">
                            <h3>{option.name}</h3>
                            <p>{option.description}</p>
                          </div>
                        </button>
                        {option.isCustom && activeParticipantIndex === 0 && (
                          <button
                            type="button"
                            className="decide-option-card__remove"
                            onClick={() => handleRemoveCustomOption(option.id)}
                            aria-label={`Remove ${option.name}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {formError && <p className="form-error" role="alert">{formError}</p>}

            <div className="rating-card__actions decide-actions">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setFormError('');
                  if (activeParticipantIndex > 0) {
                    setActiveParticipantIndex((i) => i - 1);
                  } else {
                    setStep('participants');
                  }
                }}
              >
                <ArrowLeft size={16} /> Back
              </button>
              <button
                type="button"
                className="btn btn--primary btn--lg"
                onClick={handleSubmitParticipantPicks}
              >
                {activeParticipantIndex < participants.length - 1
                  ? `Lock In & Pass to ${participants[activeParticipantIndex + 1].name}`
                  : 'Compare Choices'}
                <ArrowRight size={17} />
              </button>
            </div>
          </section>
        )}

        {/* STEP 3B: PRIVACY HANDOFF */}
        {step === 'handoff' && participants[activeParticipantIndex + 1] && (
          <div className="transition-wrap">
            <div className="panel transition-card">
              <div className="transition-card__orb"><ShieldCheck size={36} /></div>
              <span className="eyebrow">Private handoff</span>
              <h1>
                Your turn, <span>{participants[activeParticipantIndex + 1].name}!</span>
              </h1>
              <p>
                {activeParticipant?.name}’s {category.label.toLowerCase()} selections are safely locked.
                Pass the device to {participants[activeParticipantIndex + 1].name} so they can pick independently.
              </p>
              <div className="transition-card__locked">
                <span><LockKeyhole size={15} /> {activeParticipant?.name}’s choices are sealed</span>
                <small>Nothing is revealed until all {participants.length} participants finish.</small>
              </div>
              <button
                type="button"
                className="btn btn--primary btn--lg"
                onClick={() => {
                  setActiveParticipantIndex((i) => i + 1);
                  setFormError('');
                  setStep('select');
                }}
              >
                I’m Ready, Choose My Options <ArrowRight size={18} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: COMPARE CHOICES (CASE A PARTIAL OR CASE B WHEEL) */}
        {step === 'compare' && comparison && (
          <section className="decide-compare-wrap">
            {comparison.matchCase === 'partial' && !useWheelForPartial && (
              <>
                <div className="setup-intro">
                  <span className="eyebrow"><CircleCheck size={14} /> Partial match found</span>
                  <h1>You agree on <span>{comparison.commonOptions.length} {comparison.commonOptions.length === 1 ? 'choice' : 'choices'}!</span></h1>
                  <p>
                    Everyone selected {comparison.commonOptions.map((o) => o.name).join(' & ')}. Confirm your
                    final choice below, or spin the wheel to break a tie.
                  </p>
                </div>

                <div className="panel decide-match-panel">
                  <div className="decide-match-panel__head">
                    <div>
                      <h3>Common Matching Selections</h3>
                      <p>Select one matching option to confirm as your final decision</p>
                    </div>
                    {comparison.commonOptions.length > 1 && (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => setUseWheelForPartial(true)}
                      >
                        <Disc3 size={15} /> Spin Between Matches
                      </button>
                    )}
                  </div>

                  <div className="decide-options-grid decide-options-grid--compact">
                    {comparison.commonOptions.map((option) => {
                      const active = confirmedMatchId === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          className={`panel decide-option-card decide-option-card__btn ${active ? 'is-selected' : ''}`}
                          onClick={() => { setConfirmedMatchId(option.id); setFormError(''); }}
                          aria-pressed={active}
                        >
                          <div className="decide-option-card__img">
                            <img src={option.image} alt={option.name} />
                            <span className={`decide-option-card__check ${active ? 'is-checked' : ''}`}>
                              <CircleCheck size={18} />
                            </span>
                          </div>
                          <div className="decide-option-card__body">
                            <span className="status-pill decide-match-badge">
                              <CircleCheck size={12} /> All {participants.length} agreed
                            </span>
                            <h3>{option.name}</h3>
                            <p>{option.description}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {formError && <p className="form-error" role="alert">{formError}</p>}

                  <div className="decide-match-panel__actions">
                    <button type="button" className="btn btn--ghost" onClick={handleNewDecision}>
                      <RotateCcw size={15} /> Start Over
                    </button>
                    <button
                      type="button"
                      className="btn btn--primary btn--lg"
                      onClick={handleConfirmPartialChoice}
                      disabled={!confirmedMatchId}
                    >
                      Confirm Final Choice <ArrowRight size={17} />
                    </button>
                  </div>
                </div>
              </>
            )}

            {(comparison.matchCase === 'no-match' || useWheelForPartial) && (
              <>
                <div className="setup-intro">
                  <span className="eyebrow">
                    <Disc3 size={14} />
                    {useWheelForPartial ? 'Tie-breaker wheel' : 'Completely different choices'}
                  </span>
                  <h1>
                    {useWheelForPartial
                      ? <>Let the wheel pick your <span>final match!</span></>
                      : <>No exact overlap — <span>spin to decide!</span></>}
                  </h1>
                  <p>
                    {useWheelForPartial
                      ? 'Your common choices are loaded onto the TasteSync wheel.'
                      : 'Nobody picked the exact same option, so TasteSync combined every unique selection onto the wheel with zero duplicates.'}
                  </p>
                </div>

                <DecisionWheel
                  options={useWheelForPartial ? comparison.commonOptions : comparison.eligibleOptions}
                  soundEnabled={soundEnabled}
                  onToggleSound={() => setSoundEnabled((v) => !v)}
                  autoSpin
                  onSpinComplete={() => {}}
                  onConfirmWinner={handleWheelConfirm}
                />

                {useWheelForPartial && (
                  <div className="decide-center-action">
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setUseWheelForPartial(false)}
                    >
                      <ArrowLeft size={15} /> Back to Common Matches
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Breakdown of all participants' picks */}
            <section className="panel decide-breakdown">
              <h3>Participant Selections</h3>
              <div className="decide-breakdown__grid">
                {comparison.participantPicks.map(({ participant, options }, index) => (
                  <div className="decide-breakdown__card" key={participant.id}>
                    <div className="decide-breakdown__person">
                      <span className={`avatar ${index % 2 === 0 ? 'avatar--a' : 'avatar--b'}`}>
                        {participant.name.slice(0, 1).toUpperCase()}
                      </span>
                      <strong>{participant.name}</strong>
                    </div>
                    <div className="insight-tags">
                      {options.map((opt) => (
                        <span key={opt.id}>{opt.name}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </section>
        )}

        {/* STEP 5: FINAL RESULT SCREEN */}
        {step === 'result' && finalOption && (
          <section className="decide-result-wrap">
            <div className="panel decide-result-card">
              <CelebrationBurst active />

              <span className="eyebrow">
                <Sparkles size={14} />
                {resultSource === 'identical'
                  ? 'Identical selections · Randomly chosen'
                  : resultSource === 'wheel'
                    ? 'Decision Wheel Winner'
                    : 'Confirmed Group Match'}
              </span>

              <h1>Your TasteSync Decision!</h1>

              <div className="decide-result-card__hero">
                <div className="decide-result-card__img">
                  <img src={finalOption.image} alt={finalOption.name} />
                </div>
                <div className="decide-result-card__copy">
                  <span
                    className="category-pill"
                    style={{
                      color: category.color,
                      borderColor: `${category.color}55`,
                      background: `${category.color}18`,
                    }}
                  >
                    <CategoryIcon size={13} /> {category.label}
                  </span>
                  <h2>{finalOption.name}</h2>
                  <p>{finalOption.description}</p>
                  <small>
                    {resultSource === 'identical'
                      ? `All ${participants.length} participants picked the exact same list — TasteSync randomly picked one from your shared choices.`
                      : resultSource === 'wheel'
                        ? `Selected fairly from ${comparison?.eligibleOptions.length ?? 0} unique eligible choices on the decision wheel.`
                        : `Confirmed from your shared ${category.label.toLowerCase()} matches.`}
                  </small>
                </div>
              </div>

              <div className="decide-result-card__actions">
                <button type="button" className="btn btn--primary btn--lg" onClick={handleNewDecision}>
                  <RotateCcw size={17} /> Start New Decision
                </button>

                {resultSource === 'identical' && comparison && comparison.commonOptions.length > 1 && (
                  <button type="button" className="btn btn--ghost btn--lg" onClick={handleRerollIdentical}>
                    <RotateCw size={17} /> Pick Another Randomly
                  </button>
                )}

                {resultSource === 'wheel' && (
                  <button type="button" className="btn btn--ghost btn--lg" onClick={() => setStep('compare')}>
                    <RotateCw size={17} /> Spin Again
                  </button>
                )}

                {resultSource === 'partial' && comparison && comparison.commonOptions.length > 1 && (
                  <button type="button" className="btn btn--ghost btn--lg" onClick={() => setStep('compare')}>
                    <ArrowLeft size={17} /> Change Selection
                  </button>
                )}

                <button type="button" className="btn btn--ghost" onClick={onBackHome}>
                  Back to Home
                </button>
              </div>
            </div>

            {comparison && (
              <section className="panel decide-breakdown">
                <h3>How Everyone Voted</h3>
                <div className="decide-breakdown__grid">
                  {comparison.participantPicks.map(({ participant, options }, index) => (
                    <div className="decide-breakdown__card" key={participant.id}>
                      <div className="decide-breakdown__person">
                        <span className={`avatar ${index % 2 === 0 ? 'avatar--a' : 'avatar--b'}`}>
                          {participant.name.slice(0, 1).toUpperCase()}
                        </span>
                        <strong>{participant.name}</strong>
                      </div>
                      <div className="insight-tags">
                        {options.map((opt) => (
                          <span
                            key={opt.id}
                            className={opt.id === finalOption.id ? 'is-winner-tag' : ''}
                          >
                            {opt.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
