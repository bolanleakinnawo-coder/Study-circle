import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { PageLoader } from './components/ui.jsx';
import { useApp } from './context/AppContext.jsx';
import Dashboard from './pages/Dashboard.jsx';
import CheckIn from './pages/CheckIn.jsx';
import Activity from './pages/Activity.jsx';
import ReportDetail from './pages/ReportDetail.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Profile from './pages/Profile.jsx';
import { Join, NotMember, Setup, SignIn } from './pages/AuthPages.jsx';

export default function App() {
  const { status } = useApp();

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <PageLoader label="Opening StudyCircle…" />
      </div>
    );
  }

  // Not signed in: only the sign-in, join and setup pages exist.
  if (status === 'signedOut') {
    return (
      <Routes>
        <Route path="/join" element={<Join />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="*" element={<SignIn />} />
      </Routes>
    );
  }

  if (status === 'notMember') {
    return (
      <Routes>
        <Route path="/join" element={<Join />} />
        <Route path="*" element={<NotMember />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="check-in" element={<CheckIn />} />
        <Route path="activity" element={<Activity />} />
        <Route path="reports/:id" element={<ReportDetail />} />
        <Route path="leaderboard" element={<Leaderboard />} />
        <Route path="profile" element={<Profile />} />
        <Route path="members/:id" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
