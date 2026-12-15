import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import InstallPrompt from '../components/InstallPrompt.jsx';
import { ErrorBox, Field, PageLoader, Spinner } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { friendlyError, getGroup, getInvite, joinWithInvite, resetPassword, setUpGroup, signIn, signOut } from '../lib/api.js';
import { MAX_MEMBERS } from '../config.js';

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col items-center bg-page px-5 py-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy">
            <Icon name="logo" size={28} strokeWidth={2.2} className="text-[#7FB2FF]" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm leading-relaxed text-ink-muted">{subtitle}</p>}
        </div>
        {children}
        {footer}
      </div>
    </div>
  );
}

function useFormState(initial) {
  const [values, setValues] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState({});
  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));
  return { values, set, fieldErrors, setFieldErrors };
}

function validateAccount({ name, email, password }, needName = true) {
  const e = {};
  if (needName && name.trim().length < 2) e.name = 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = 'Please enter a valid email address.';
  if (password.length < 8) e.password = 'Password must be at least 8 characters.';
  return e;
}

const NO_AUTOCORRECT = { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false };

/** Password box with a show/hide eye button. */
function PasswordInput({ id, value, onChange, autoComplete, invalid }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        className={`input h-[50px] pr-12 ${invalid ? 'input-error' : ''}`}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        {...NO_AUTOCORRECT}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-ink-faint hover:text-ink"
      >
        <Icon name={visible ? 'eyeOff' : 'eye'} size={20} />
      </button>
    </div>
  );
}

function AccountFields({ values, set, fieldErrors, lockedEmail }) {
  return (
    <>
      <Field id="name" label="Full name" error={fieldErrors.name}>
        <input id="name" className="input h-[50px]" autoComplete="name" value={values.name} onChange={set('name')} />
      </Field>
      <Field id="email" label="Email" error={fieldErrors.email}>
        <input
          id="email"
          type="email"
          inputMode="email"
          className="input h-[50px]"
          autoComplete="email"
          value={values.email}
          onChange={set('email')}
          readOnly={Boolean(lockedEmail)}
          {...NO_AUTOCORRECT}
        />
      </Field>
      <Field id="password" label="Password" hint="At least 8 characters." error={fieldErrors.password}>
        <PasswordInput id="password" autoComplete="new-password" value={values.password} onChange={set('password')} invalid={Boolean(fieldErrors.password)} />
      </Field>
    </>
  );
}

export function SignIn() {
  const { values, set, fieldErrors, setFieldErrors } = useFormState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    getGroup().then((g) => setNeedsSetup(!g)).catch(() => {});
  }, []);

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to StudyCircle. You'll stay signed in on this device."
      footer={
        <div className="flex flex-col gap-4">
          <p className="text-center text-[13px] text-ink-muted">
            New here? StudyCircle is invite only. Ask the group admin for your invite link.
          </p>
          {needsSetup && (
            <Link to="/setup" className="text-center text-sm font-semibold text-brand">
              Setting up StudyCircle for the first time? Start here
            </Link>
          )}
          <InstallPrompt />
        </div>
      }
    >
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const errs = validateAccount({ ...values, name: 'x' }, false);
          delete errs.password;
          if (!values.password) errs.password = 'Enter your password.';
          setFieldErrors(errs);
          if (Object.keys(errs).length) return;
          setBusy(true);
          setError('');
          try {
            await signIn(values.email.trim(), values.password);
          } catch (err) {
            setError(friendlyError(err));
            setBusy(false);
          }
        }}
      >
        <Field id="email" label="Email" error={fieldErrors.email}>
          <input id="email" type="email" inputMode="email" className="input h-[50px]" autoComplete="username" value={values.email} onChange={set('email')} {...NO_AUTOCORRECT} />
        </Field>
        <Field id="password" label="Password" error={fieldErrors.password}>
          <PasswordInput id="password" autoComplete="current-password" value={values.password} onChange={set('password')} invalid={Boolean(fieldErrors.password)} />
        </Field>
        <button
          type="button"
          className="-mt-2 self-end py-1 text-[13px] font-semibold text-brand"
          onClick={async () => {
            setError('');
            setNotice('');
            const email = values.email.trim();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
              setFieldErrors({ email: 'Type your email above, then tap "Forgot password?" again.' });
              return;
            }
            try {
              await resetPassword(email);
              setNotice(`If ${email} has an account, a reset link is on its way. Check your inbox and spam folder.`);
            } catch (err) {
              setError(friendlyError(err));
            }
          }}
        >
          Forgot password?
        </button>
        {notice && (
          <div role="status" className="rounded-xl border border-done-line bg-done-bg px-4 py-3 text-sm leading-relaxed text-done-dark">
            {notice}
          </div>
        )}
        <ErrorBox>{error}</ErrorBox>
        <button type="submit" className="btn-primary min-h-[52px] text-base" disabled={busy}>
          {busy && <Spinner />} Sign in
        </button>
      </form>
    </AuthShell>
  );
}

export function Join() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { status, setJoining } = useApp();
  const code = params.get('invite') || '';
  const [invite, setInvite] = useState(undefined);
  const [group, setGroup] = useState(undefined);
  const { values, set, fieldErrors, setFieldErrors } = useFormState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([getInvite(code), getGroup()])
      .then(([inv, g]) => {
        setInvite(inv);
        setGroup(g);
        if (inv?.email) set('email')({ target: { value: inv.email } });
      })
      .catch(() => {
        setInvite(null);
        setGroup(null);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  useEffect(() => {
    if (status === 'member') navigate('/', { replace: true });
  }, [status, navigate]);

  if (invite === undefined) return <PageLoader label="Checking your invite…" />;

  if (!invite || !group) {
    return (
      <AuthShell title="Invite not valid" subtitle="This invite link is invalid, already used or expired. Ask the group admin for a new one.">
        <Link to="/" className="btn-primary">Go to sign in</Link>
      </AuthShell>
    );
  }
  if (group.memberCount >= MAX_MEMBERS) {
    return (
      <AuthShell title="StudyCircle is full" subtitle={`The group already has ${MAX_MEMBERS} members. Ask the admin to free a place.`}>
        <Link to="/" className="btn-primary">Go to sign in</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Join StudyCircle" subtitle="You've been invited to the group. Create your account to start checking in.">
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const errs = validateAccount(values);
          setFieldErrors(errs);
          if (Object.keys(errs).length) return;
          setBusy(true);
          setError('');
          setJoining(true);
          try {
            await joinWithInvite({ name: values.name.trim(), email: values.email.trim(), password: values.password, code });
            navigate('/', { replace: true });
          } catch (err) {
            setError(friendlyError(err));
            setBusy(false);
          } finally {
            setJoining(false);
          }
        }}
      >
        <AccountFields values={values} set={set} fieldErrors={fieldErrors} lockedEmail={invite.email} />
        <ErrorBox>{error}</ErrorBox>
        <button type="submit" className="btn-done min-h-[52px] text-base" disabled={busy}>
          {busy && <Spinner />} Create my account
        </button>
        <p className="text-center text-[13px] text-ink-muted">
          Already have an account? <Link to="/" className="font-semibold text-brand">Sign in</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function Setup() {
  const navigate = useNavigate();
  const { setJoining } = useApp();
  const [group, setGroup] = useState(undefined);
  const { values, set, fieldErrors, setFieldErrors } = useFormState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getGroup().then(setGroup).catch(() => setGroup(null));
  }, []);

  if (group === undefined) return <PageLoader />;
  if (group) {
    return (
      <AuthShell title="Already set up" subtitle="StudyCircle already has an admin. Ask them for an invite link.">
        <Link to="/" className="btn-primary">Go to sign in</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Set up StudyCircle" subtitle="You're the first person here, so you'll be the group admin. You can then invite up to 14 others.">
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const errs = validateAccount(values);
          setFieldErrors(errs);
          if (Object.keys(errs).length) return;
          setBusy(true);
          setError('');
          setJoining(true);
          try {
            await setUpGroup({ name: values.name.trim(), email: values.email.trim(), password: values.password });
            navigate('/profile', { replace: true });
          } catch (err) {
            setError(friendlyError(err));
            setBusy(false);
          } finally {
            setJoining(false);
          }
        }}
      >
        <AccountFields values={values} set={set} fieldErrors={fieldErrors} />
        <ErrorBox>{error}</ErrorBox>
        <button type="submit" className="btn-primary min-h-[52px] text-base" disabled={busy}>
          {busy && <Spinner />} Create admin account
        </button>
      </form>
    </AuthShell>
  );
}

export function NotMember() {
  const { user } = useApp();
  const [link, setLink] = useState('');
  const navigate = useNavigate();
  return (
    <AuthShell
      title="You're not in the group"
      subtitle={`${user?.email || 'This account'} isn't a StudyCircle member (yet). If you have an invite link, paste it below.`}
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const match = link.match(/invite=([A-Za-z0-9_-]+)/);
          const code = match ? match[1] : link.trim();
          if (!code) return;
          await signOut();
          navigate(`/join?invite=${encodeURIComponent(code)}`);
        }}
      >
        <label htmlFor="invite-link" className="label">Invite link</label>
        <input id="invite-link" className="input h-[50px]" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…/join?invite=…" />
        <button type="submit" className="btn-done">Use invite</button>
      </form>
      <button type="button" className="btn-outline" onClick={() => signOut()}>
        Sign out
      </button>
    </AuthShell>
  );
}

export function NotConfigured() {
  return (
    <AuthShell
      title="Almost there"
      subtitle="StudyCircle isn't connected to Firebase yet. Add the VITE_FIREBASE_* settings (see README.md) and redeploy."
    />
  );
}
