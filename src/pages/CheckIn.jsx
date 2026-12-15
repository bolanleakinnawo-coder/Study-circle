import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { ErrorBox, Field, PageLoader, Spinner } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useReport, useReports } from '../lib/useReports.js';
import { friendlyError, saveTodayReport } from '../lib/api.js';
import { longDate } from '../lib/dates.js';
import { formatDuration } from '../lib/format.js';
import { storage, useOnline } from '../lib/hooks.js';
import { SUMMARY_MIN_LENGTH } from '../config.js';

const EMPTY = { course: '', topic: '', hours: 0, minutes: 0, summary: '', difficulties: '' };
const QUICK = [30, 60, 90, 120, 180, 240];

function validate(f) {
  const e = {};
  const duration = f.hours * 60 + f.minutes;
  if (!f.course.trim()) e.course = 'Enter the course you studied.';
  else if (f.course.trim().length > 60) e.course = 'Keep the course under 60 characters.';
  if (!f.topic.trim()) e.topic = 'Enter the topic you covered.';
  else if (f.topic.trim().length > 120) e.topic = 'Keep the topic under 120 characters.';
  if (duration <= 0) e.duration = 'Add how long you studied.';
  if (duration > 1440) e.duration = 'That is more than 24 hours.';
  const len = f.summary.trim().length;
  if (!len) e.summary = 'Tell the group what you learned today.';
  else if (len < SUMMARY_MIN_LENGTH) e.summary = `Write at least ${SUMMARY_MIN_LENGTH} characters. You have ${len}.`;
  else if (len > 5000) e.summary = 'Keep it under 5,000 characters.';
  if (f.difficulties.trim().length > 2000) e.difficulties = 'Keep this under 2,000 characters.';
  return e;
}

function Stepper({ label, value, unit, onChange, step, max }) {
  return (
    <div className="flex h-[52px] items-center justify-between rounded-xl border border-[#D5DCE8] bg-white px-1.5">
      <button
        type="button"
        aria-label={`Less ${label}`}
        onClick={() => onChange(Math.max(0, value - step))}
        className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft text-xl font-bold text-brand"
      >
        −
      </button>
      <span className="text-base font-bold" aria-live="polite">
        {value} <span className="text-xs font-medium text-ink-muted">{unit}</span>
      </span>
      <button
        type="button"
        aria-label={`More ${label}`}
        onClick={() => onChange(Math.min(max, value + step))}
        className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft text-xl font-bold text-brand"
      >
        +
      </button>
    </div>
  );
}

function Success({ report, streak, edited }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-10 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-done text-white">
        <Icon name="check" size={32} strokeWidth={2.6} />
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight">{edited ? 'Report updated' : 'Check-in complete'}</h1>
      <p className="text-sm leading-relaxed text-ink-soft">
        {edited
          ? 'Your changes are saved. Your check-in still counts once for today.'
          : `Well done. You're on a ${streak}-day streak. ${report.course} · ${formatDuration(report.duration)} recorded.`}
      </p>
      <div className="mt-2 grid w-full grid-cols-2 gap-2.5">
        <Link to={`/reports/${report.id}`} className="btn-outline text-sm">
          View report
        </Link>
        <Link to="/" className="btn-done text-sm">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}

export default function CheckIn() {
  const { user, me, today } = useApp();
  const online = useOnline();
  const reportId = `${user.uid}_${today}`;
  const { report: existing } = useReport(reportId);
  const { reports: mine } = useReports({ scope: 'member', memberId: user.uid, today });
  const draftKey = `sc-draft-${user.uid}-${today}`;

  const [form, setForm] = useState(null);
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const [draftSaved, setDraftSaved] = useState(false);
  const loadedFor = useRef(null);

  // Fill the form once: from today's report (editing), a saved draft, or empty.
  useEffect(() => {
    if (existing === undefined || loadedFor.current === reportId) return;
    loadedFor.current = reportId;
    const draft = storage.get(draftKey);
    if (draft) {
      setForm({ ...EMPTY, ...draft });
      setDraftSaved(true);
    } else if (existing) {
      setForm({
        course: existing.course,
        topic: existing.topic,
        hours: Math.floor(existing.duration / 60),
        minutes: existing.duration % 60,
        summary: existing.summary,
        difficulties: existing.difficulties || '',
      });
    } else {
      setForm(EMPTY);
    }
  }, [existing, reportId, draftKey]);

  const courses = useMemo(
    () => [...new Set((mine || []).map((r) => r.course))].slice(0, 8),
    [mine]
  );

  if (done) return <Success report={done.report} streak={done.streak} edited={done.edited} />;
  if (!form || existing === undefined) return <PageLoader />;

  const isEdit = Boolean(existing);
  const errors = validate(form);
  const show = (k) => (submitAttempted || touched[k]) && errors[k];
  const summaryLen = form.summary.trim().length;
  const progress = Math.min(100, Math.round((summaryLen / SUMMARY_MIN_LENGTH) * 100));
  const duration = form.hours * 60 + form.minutes;

  const update = (patch) => {
    const next = { ...form, ...patch };
    setForm(next);
    storage.set(draftKey, next);
    setDraftSaved(true);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitAttempted(true);
    setError('');
    if (Object.keys(errors).length) {
      const first = ['course', 'topic', 'duration', 'summary', 'difficulties'].find((k) => errors[k]);
      document.getElementById(first === 'duration' ? 'hours' : first)?.focus();
      return;
    }
    if (!online) {
      setError("You're offline, so your report has NOT been submitted. Your draft is saved on this phone. Submit it when you're back online.");
      return;
    }
    setSaving(true);
    const fields = {
      course: form.course.trim(),
      topic: form.topic.trim(),
      duration,
      summary: form.summary.trim(),
      difficulties: form.difficulties.trim(),
    };
    try {
      await saveTodayReport(user.uid, fields, { isEdit });
      storage.remove(draftKey);
      const streak = isEdit ? me.stats.currentStreak : (me.stats.checkedInToday ? me.stats.currentStreak : me.stats.currentStreak + 1);
      setDone({ report: { id: reportId, ...fields }, streak, edited: isEdit });
      window.scrollTo(0, 0);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="mx-auto flex max-w-2xl flex-col gap-5">
      <div className="flex items-center gap-3">
        <Link to="/" aria-label="Back to dashboard" className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-ink shadow-card md:hidden">
          <Icon name="back" size={20} strokeWidth={2.2} />
        </Link>
        <div>
          <h1 className="text-[22px] font-extrabold tracking-tight">{isEdit ? "Edit today's report" : 'Daily check-in'}</h1>
          <p className="text-[13px] font-medium text-ink-muted">{longDate(today)}</p>
        </div>
      </div>

      {isEdit ? (
        <div className="flex items-start gap-3 rounded-2xl border border-[#BFE8CF] bg-done-bg p-4 text-sm leading-relaxed text-done-dark">
          <Icon name="check" size={20} strokeWidth={2.4} className="mt-0.5 shrink-0" />
          You've already checked in today. Changes here update your report and won't add another check-in.
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-2xl bg-navy p-4">
          <Icon name="bulb" size={20} className="mt-0.5 shrink-0 text-[#7FB2FF]" />
          <p className="text-sm leading-relaxed text-[#DCE5F7]">
            <strong className="text-white">Don't just tell us you studied.</strong> Tell us what you learned.
          </p>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
        <Field id="course" label="Course / subject" error={show('course')}>
          <input
            id="course"
            className={`input h-[50px] ${show('course') ? 'input-error' : ''}`}
            placeholder="e.g. CSC 401"
            value={form.course}
            maxLength={60}
            autoCapitalize="characters"
            list="course-options"
            onChange={(e) => update({ course: e.target.value })}
            onBlur={() => setTouched((t) => ({ ...t, course: true }))}
            aria-invalid={Boolean(show('course'))}
          />
          <datalist id="course-options">
            {courses.map((c) => <option key={c} value={c} />)}
          </datalist>
        </Field>
        <Field id="topic" label="Topic covered" error={show('topic')}>
          <input
            id="topic"
            className={`input h-[50px] ${show('topic') ? 'input-error' : ''}`}
            placeholder="e.g. Process Management"
            value={form.topic}
            maxLength={120}
            onChange={(e) => update({ topic: e.target.value })}
            onBlur={() => setTouched((t) => ({ ...t, topic: true }))}
            aria-invalid={Boolean(show('topic'))}
          />
        </Field>
      </div>

      <div className="flex flex-col gap-2">
        <span className="label" id="hours">Study duration</span>
        <div className="grid grid-cols-2 gap-3">
          <Stepper label="hours" value={form.hours} unit="hrs" step={1} max={24} onChange={(hours) => update({ hours })} />
          <Stepper label="minutes" value={form.minutes} unit="min" step={15} max={45} onChange={(minutes) => update({ minutes })} />
        </div>
        <div className="flex flex-wrap gap-2">
          {QUICK.map((m) => {
            const active = duration === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => update({ hours: Math.floor(m / 60), minutes: m % 60 })}
                className={`min-h-[36px] rounded-full border px-3 text-[13px] font-semibold ${
                  active ? 'border-brand-ring bg-[#DCE7FF] text-brand-dark' : 'border-[#D5DCE8] bg-white text-ink-soft'
                }`}
              >
                {formatDuration(m)}
              </button>
            );
          })}
        </div>
        {show('duration') && <p className="text-[13px] font-medium text-red-700">{errors.duration}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="summary" className="label">
          What did you learn today? <span className="text-[#C2410C]">*</span>
        </label>
        <p className="-mt-1 text-[13px] leading-relaxed text-ink-muted">
          Explain it like you're teaching someone: key definitions, steps, examples. You'll revise from this later.
        </p>
        <textarea
          id="summary"
          rows={12}
          className={`input min-h-[280px] resize-y py-3 leading-relaxed ${
            show('summary') ? 'input-error' : summaryLen >= SUMMARY_MIN_LENGTH ? 'border-done' : ''
          }`}
          placeholder="Today I studied… I learned that… The main steps are… An example is…"
          value={form.summary}
          maxLength={5000}
          onChange={(e) => update({ summary: e.target.value })}
          onBlur={() => setTouched((t) => ({ ...t, summary: true }))}
          aria-invalid={Boolean(show('summary'))}
          aria-describedby="summary-count"
        />
        <div className="flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
            <div className={`h-full rounded-full transition-all ${progress >= 100 ? 'bg-done' : 'bg-brand'}`} style={{ width: `${progress}%` }} />
          </div>
          <span id="summary-count" className={`text-xs font-semibold ${summaryLen >= SUMMARY_MIN_LENGTH ? 'text-[#15803D]' : 'text-ink-muted'}`}>
            {summaryLen >= SUMMARY_MIN_LENGTH ? `${summaryLen} characters · minimum met` : `${summaryLen} / ${SUMMARY_MIN_LENGTH} minimum`}
          </span>
        </div>
        {show('summary') && <p className="text-[13px] font-medium text-red-700">{errors.summary}</p>}
      </div>

      <Field
        id="difficulties"
        label={<>What did you find difficult? <span className="font-medium text-ink-muted">(optional)</span></>}
        error={show('difficulties')}
      >
        <textarea
          id="difficulties"
          rows={4}
          className="input min-h-[110px] resize-y py-3 leading-relaxed"
          placeholder="Anything you didn't understand, need to revisit, or want to ask the group"
          value={form.difficulties}
          maxLength={2000}
          onChange={(e) => update({ difficulties: e.target.value })}
        />
      </Field>

      <ErrorBox>{error}</ErrorBox>

      <div className="flex flex-col gap-2">
        <button type="submit" disabled={saving} className="btn-done min-h-[54px] text-base">
          {saving ? <Spinner /> : <Icon name="check" size={20} strokeWidth={2.6} />}
          {saving ? 'Submitting…' : isEdit ? 'Save changes' : 'Submit study report'}
        </button>
        {draftSaved && !saving && (
          <p className="text-center text-xs text-ink-muted">
            Draft saved on this phone{isEdit ? '' : ' (not submitted yet)'}.
          </p>
        )}
        {!isEdit && (
          <p className="text-center text-xs leading-relaxed text-ink-muted">
            You can edit today's report until midnight (Lagos time). Editing won't add another check-in.
          </p>
        )}
      </div>
    </form>
  );
}
