import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import ReportCard from '../components/ReportCard.jsx';
import { EmptyState, ErrorBox, PageLoader } from '../components/ui.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useReport } from '../lib/useReports.js';
import { longDate } from '../lib/dates.js';

export default function ReportDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, today, membersById } = useApp();
  const { report, error } = useReport(id);

  if (report === undefined) return <PageLoader />;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/activity'))}
          aria-label="Go back"
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-ink shadow-card"
        >
          <Icon name="back" size={20} strokeWidth={2.2} />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-extrabold tracking-tight">Study report</h1>
          {report && <p className="text-[13px] text-ink-muted">{longDate(report.studyDate)}</p>}
        </div>
      </div>

      <ErrorBox>{error}</ErrorBox>

      {!report ? (
        <EmptyState title="Report not found">This report doesn't exist or was removed.</EmptyState>
      ) : (
        <>
          <ReportCard report={report} showDate clamp={false} />
          <div className="flex flex-wrap gap-2.5">
            {report.userId === user.uid && report.studyDate === today && (
              <Link to="/check-in" className="btn-primary text-sm">
                <Icon name="edit" size={17} /> Edit today's report
              </Link>
            )}
            {membersById.get(report.userId) && (
              <Link to={report.userId === user.uid ? '/profile' : `/members/${report.userId}`} className="btn-outline text-sm">
                See {report.userId === user.uid ? 'your' : `${membersById.get(report.userId).name}'s`} study history
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}
