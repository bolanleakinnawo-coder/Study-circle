import { useCallback, useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import { ErrorBox, Spinner } from './ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { cancelInvite, createInvite, friendlyError, inviteLink, listOpenInvites, removeMember } from '../lib/api.js';
import { MAX_MEMBERS } from '../config.js';

function InviteRow({ invite, onCancel }) {
  const [copied, setCopied] = useState(false);
  const link = inviteLink(invite.code);
  const message = `Join our StudyCircle study group: ${link}`;
  return (
    <li className="flex flex-col gap-2 border-b border-[#EEF1F6] py-3 last:border-0">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-semibold">{invite.email || 'Anyone with the link'}</span>
        <span className="shrink-0 text-xs text-ink-muted">
          expires {invite.expiresAt.toDate().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
        </span>
      </div>
      <code className="truncate rounded-lg bg-page px-2.5 py-1.5 text-xs text-ink-soft">{link}</code>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-soft min-h-[38px] px-3 text-[13px]"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              window.prompt('Copy this invite link:', link);
            }
          }}
        >
          <Icon name="copy" size={15} /> {copied ? 'Copied' : 'Copy link'}
        </button>
        <a
          className="btn min-h-[38px] bg-[#E7F8EE] px-3 text-[13px] text-[#0E6B36]"
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
        >
          Send on WhatsApp
        </a>
        <button type="button" className="btn-outline min-h-[38px] px-3 text-[13px]" onClick={() => onCancel(invite.code)}>
          Cancel
        </button>
      </div>
    </li>
  );
}

/** The admin's small tools: invite links and removing members. */
export default function AdminPanel() {
  const { user, members } = useApp();
  const [invites, setInvites] = useState(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setInvites(await listOpenInvites());
    } catch (err) {
      setError(friendlyError(err));
      setInvites([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const memberCount = members?.length || 0;
  const openCount = invites?.length || 0;
  const placesLeft = MAX_MEMBERS - memberCount - openCount;

  return (
    <section className="card flex flex-col gap-4 p-4">
      <div>
        <h2 className="text-[15px] font-bold">Admin: invite members</h2>
        <p className="text-[13px] text-ink-muted">
          {memberCount} of {MAX_MEMBERS} members · {openCount} open {openCount === 1 ? 'invite' : 'invites'}. Each link works once and expires after 14 days.
        </p>
      </div>

      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          if (placesLeft <= 0) {
            setError('Every free place already has a member or an open invite. Cancel an invite or remove a member first.');
            return;
          }
          setBusy(true);
          try {
            await createInvite(user.uid, email);
            setEmail('');
            await load();
          } catch (err) {
            setError(friendlyError(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <label htmlFor="invite-email" className="sr-only">Email (optional)</label>
        <input
          id="invite-email"
          type="email"
          className="input h-[46px] sm:flex-1"
          placeholder="Their email (optional)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" className="btn-primary text-sm" disabled={busy}>
          {busy ? <Spinner /> : <Icon name="link" size={17} />} Create invite link
        </button>
      </form>

      <ErrorBox>{error}</ErrorBox>

      {invites === null ? (
        <Spinner className="text-brand" />
      ) : invites.length > 0 ? (
        <ul>
          {invites.map((inv) => (
            <InviteRow
              key={inv.code}
              invite={inv}
              onCancel={async (code) => {
                try {
                  await cancelInvite(code);
                  await load();
                } catch (err) {
                  setError(friendlyError(err));
                }
              }}
            />
          ))}
        </ul>
      ) : null}

      <details className="rounded-xl bg-page px-3 py-2">
        <summary className="cursor-pointer py-1 text-sm font-semibold text-ink-soft">Manage members</summary>
        <ul className="mt-1">
          {(members || []).map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-2 border-b border-line py-2 last:border-0">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{m.name}</p>
                <p className="truncate text-xs text-ink-muted">{m.email}</p>
              </div>
              {m.id !== user.uid && (
                <button
                  type="button"
                  className="flex h-10 items-center gap-1 rounded-lg px-2 text-[13px] font-semibold text-[#B42318] hover:bg-red-50"
                  onClick={async () => {
                    if (!window.confirm(`Remove ${m.name} from StudyCircle? Their place will be freed.`)) return;
                    try {
                      await removeMember(m.id);
                    } catch (err) {
                      setError(friendlyError(err));
                    }
                  }}
                >
                  <Icon name="trash" size={15} /> Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
