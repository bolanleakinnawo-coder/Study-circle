import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase.js';
import { lagosDate } from '../lib/dates.js';
import { computeStats } from '../lib/stats.js';

const AppContext = createContext(null);

/**
 * status:
 *   'loading'    – checking the saved sign-in
 *   'signedOut'  – show the sign-in page
 *   'notMember'  – signed in, but not (or no longer) a member
 *   'member'     – full access
 */
export function AppProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [member, setMember] = useState(undefined);
  const [membersRaw, setMembersRaw] = useState(null);
  const [statsRaw, setStatsRaw] = useState(null);
  const [today, setToday] = useState(lagosDate());
  // True while an account is being created, so the join form isn't swapped out mid-way.
  const [joining, setJoining] = useState(false);

  // Keep "today" correct if the app stays open past midnight.
  useEffect(() => {
    const id = setInterval(() => setToday(lagosDate()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u)), []);

  // The signed-in member's own document.
  // Only trust it once the server has confirmed it: right after joining, the app
  // sees its own not-yet-saved write first, and the rules would still refuse reads.
  useEffect(() => {
    if (!user) {
      setMember(user === null ? null : undefined);
      return undefined;
    }
    setMember(undefined);
    return onSnapshot(
      doc(db, 'members', user.uid),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.hasPendingWrites) return;
        setMember(snap.exists() ? { id: snap.id, ...snap.data() } : null);
      },
      () => setMember(null)
    );
  }, [user]);

  // Live group data: every member and their day totals (small: max 15 of each).
  // If a listener is refused or drops, it reconnects a few seconds later instead of
  // leaving the app stuck on "Loading".
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!member) {
      setMembersRaw(null);
      setStatsRaw(null);
      return undefined;
    }
    let timer;
    const again = (err) => {
      console.warn('StudyCircle: reconnecting group data', err?.code || err);
      clearTimeout(timer);
      timer = setTimeout(() => setRetry((n) => n + 1), 2500);
    };
    const unsubMembers = onSnapshot(
      collection(db, 'members'),
      (snap) => setMembersRaw(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      again
    );
    const unsubStats = onSnapshot(
      collection(db, 'stats'),
      (snap) => {
        const map = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          map[d.id] = { days: data.days || {}, rests: data.rests || {} };
        });
        setStatsRaw(map);
      },
      again
    );
    return () => {
      clearTimeout(timer);
      unsubMembers();
      unsubStats();
    };
    // Only re-subscribe when the signed-in person changes, or to retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member?.id, retry]);

  const members = useMemo(() => {
    if (!membersRaw || !statsRaw) return null;
    return membersRaw
      .map((m) => ({
        ...m,
        isMe: m.id === user?.uid,
        days: statsRaw[m.id]?.days || {},
        rests: statsRaw[m.id]?.rests || {},
        stats: computeStats(statsRaw[m.id]?.days, today, statsRaw[m.id]?.rests),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [membersRaw, statsRaw, today, user?.uid]);

  const membersById = useMemo(() => new Map((members || []).map((m) => [m.id, m])), [members]);

  let status = 'loading';
  if (user === null) status = 'signedOut';
  else if (user && member === null) status = joining ? 'signedOut' : 'notMember';
  else if (user && member) status = 'member';

  const value = {
    status,
    user,
    member,
    isAdmin: member?.role === 'admin',
    members,
    membersById,
    me: members?.find((m) => m.isMe) || null,
    today,
    setJoining,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
