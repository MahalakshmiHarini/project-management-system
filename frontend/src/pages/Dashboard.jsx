import { FolderKanban, CheckSquare, Clock, TrendingUp, Loader2, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDashboard } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { Card, Badge, Spinner, statusBadgeColor, priorityBadgeColor, formatStatus } from '../components/ui/index.jsx';
import { format } from 'date-fns';

function StatCard({ label, value, icon: Icon, color, sub }) {
  const colors = {
    indigo: 'bg-indigo-50 text-indigo-600',
    green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    blue: 'bg-blue-50 text-blue-600',
  };
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
          {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
        </div>
        <div className={`p-2.5 rounded-xl ${colors[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, isLoading, isError } = useDashboard();

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <Spinner className="w-8 h-8" />
    </div>
  );

  if (isError) return (
    <div className="flex items-center gap-2 text-red-600 justify-center h-64">
      <AlertCircle className="w-5 h-5" /> Failed to load dashboard
    </div>
  );

  const { stats, recentProjects, recentTasks } = data;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
          {user?.fullName?.split(' ')[0]} 👋
        </h1>
        <p className="text-sm text-gray-500 mt-1">Here's what's happening with your projects.</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Projects" value={stats.projects.total} icon={FolderKanban} color="indigo" />
        <StatCard label="Total Tasks" value={stats.tasks.total} icon={CheckSquare} color="blue" />
        <StatCard label="Completed Tasks" value={stats.tasks.completed} icon={TrendingUp} color="green"
          sub={`${stats.tasks.completionRate}% completion rate`} />
        <StatCard label="Pending Tasks" value={stats.tasks.pending} icon={Clock} color="yellow" />
      </div>

      {/* Progress bar */}
      {stats.tasks.total > 0 && (
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-gray-700">Overall task completion</p>
            <span className="text-sm font-bold text-indigo-600">{stats.tasks.completionRate}%</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all duration-500"
              style={{ width: `${stats.tasks.completionRate}%` }}
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-500">
            <span>{stats.tasks.completed} completed</span>
            <span>{stats.tasks.inProgress} in progress</span>
            <span>{stats.tasks.pending} pending</span>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Projects */}
        <Card>
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Recent Projects</h2>
            <Link to="/projects" className="text-xs text-indigo-600 hover:underline font-medium">View all</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {recentProjects.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">No projects yet</p>
            ) : recentProjects.map((p) => (
              <Link key={p.id} to={`/projects/${p.id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 transition">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{p.name}</p>
                  <p className="text-xs text-gray-500">{p._count?.tasks || 0} tasks</p>
                </div>
                <Badge color={statusBadgeColor(p.status)}>{formatStatus(p.status)}</Badge>
              </Link>
            ))}
          </div>
        </Card>

        {/* Recent Tasks */}
        <Card>
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Recent Tasks</h2>
            <Link to="/tasks" className="text-xs text-indigo-600 hover:underline font-medium">View all</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {recentTasks.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">No tasks yet</p>
            ) : recentTasks.map((t) => (
              <div key={t.id} className="flex items-center justify-between px-5 py-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{t.name}</p>
                  <p className="text-xs text-gray-500 truncate">{t.project?.name}</p>
                </div>
                <div className="flex items-center gap-2 ml-2 flex-shrink-0">
                  <Badge color={priorityBadgeColor(t.priority)}>{t.priority}</Badge>
                  <Badge color={statusBadgeColor(t.status)}>{formatStatus(t.status)}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
