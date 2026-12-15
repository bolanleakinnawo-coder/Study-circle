import { useEffect, useState } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../firebase.js';
import { addDays } from './dates.js';
import { friendlyError } from './api.js';

const fromDoc = (d) => {
  const data = d.data();
  return {
    id: d.id,
    ...data,
    createdAt: data.createdAt?.toDate() || null,
    updatedAt: data.updatedAt?.toDate() || null,
    reactedBy: data.reactedBy || [],
  };
};

const newestFirst = (a, b) =>
  b.studyDate.localeCompare(a.studyDate) || (b.createdAt?.getTime() ?? Infinity) - (a.createdAt?.getTime() ?? Infinity);

/**
 * Live list of reports.
 * scope: 'today' | 'week' | 'all' | 'member' (with memberId)
 */
export function useReports({ scope = 'today', today, memberId, max = 30 }) {
  const [state, setState] = useState({ reports: null, error: '', hasMore: false });

  useEffect(() => {
    if (!today) return undefined;
    const col = collection(db, 'reports');
    let q;
    if (scope === 'today') q = query(col, where('studyDate', '==', today));
    else if (scope === 'week') q = query(col, where('studyDate', '>=', addDays(today, -6)), orderBy('studyDate', 'desc'), limit(max + 1));
    else if (scope === 'member') q = query(col, where('userId', '==', memberId));
    else q = query(col, orderBy('studyDate', 'desc'), limit(max + 1));

    setState((s) => ({ ...s, error: '' }));
    return onSnapshot(
      q,
      (snap) => {
        const all = snap.docs.map(fromDoc).sort(newestFirst);
        const limited = scope === 'week' || scope === 'all';
        setState({ reports: limited ? all.slice(0, max) : all, hasMore: limited && all.length > max, error: '' });
      },
      (err) => setState({ reports: [], hasMore: false, error: friendlyError(err) })
    );
  }, [scope, today, memberId, max]);

  return state;
}

export function useReport(id) {
  const [state, setState] = useState({ report: undefined, error: '' });
  useEffect(() => {
    if (!id) return undefined;
    return onSnapshot(
      doc(db, 'reports', id),
      (snap) => setState({ report: snap.exists() ? fromDoc(snap) : null, error: '' }),
      (err) => setState({ report: null, error: friendlyError(err) })
    );
  }, [id]);
  return state;
}
