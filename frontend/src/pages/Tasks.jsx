import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, CheckSquare, Search, Trash2, Edit } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { useTasks, useCreateTask, useUpdateTask, useDeleteTask, useProjects } from '../hooks/useApi';
import {
  Button, Card, Badge, Spinner, EmptyState, Modal, ConfirmModal,
  Input, Select, Textarea, statusBadgeColor, priorityBadgeColor, formatStatus
} from '../components/ui/index.jsx';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']),
  dueDate: z.string().optional(),
  projectId: z.string().min(1, 'Project is required'),
});

function TaskForm({ onSubmit, defaultValues, loading, onClose, projects }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: defaultValues || { priority: 'MEDIUM', status: 'PENDING' },
  });
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input label="Task Name *" placeholder="e.g. Write unit tests" error={errors.name?.message} {...register('name')} />
      <Textarea label="Description" placeholder="Task details..." {...register('description')} />
      <Select label="Project *" error={errors.projectId?.message} {...register('projectId')}>
        <option value="">Select a project...</option>
        {projects?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </Select>
      <div className="grid grid-cols-2 gap-3">
        <Select label="Priority" {...register('priority')}>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
        </Select>
        <Select label="Status" {...register('status')}>
          <option value="PENDING">Pending</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
        </Select>
      </div>
      <Input label="Due Date" type="date" {...register('dueDate')} />
      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
        <Button type="submit" className="flex-1" loading={loading}>Save Task</Button>
      </div>
    </form>
  );
}

export default function Tasks() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const { data, isLoading } = useTasks({
    search, status: statusFilter || undefined, priority: priorityFilter || undefined, page, limit: 15,
  });
  const { data: projectsData } = useProjects({ limit: 100 });
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const tasks = data?.data || [];
  const pagination = data?.pagination;
  const projects = projectsData?.data || [];

  const handleCreate = async (values) => {
    await createTask.mutateAsync(values);
    setShowCreate(false);
  };

  const handleUpdate = async (values) => {
    await updateTask.mutateAsync({ id: editTask.id, ...values });
    setEditTask(null);
  };

  const handleDelete = async () => {
    await deleteTask.mutateAsync(deleteId);
    setDeleteId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
          <p className="text-sm text-gray-500 mt-0.5">{pagination?.total ?? 0} total</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4" /> New Task
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        >
          <option value="">All Priorities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
        </select>
      </div>

      {/* Task list */}
      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner className="w-8 h-8" /></div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks found"
          description={search || statusFilter || priorityFilter ? 'Try adjusting your filters.' : 'Create your first task to get started.'}
          action={!search && !statusFilter && !priorityFilter && (
            <Button onClick={() => setShowCreate(true)}><Plus className="w-4 h-4" /> New Task</Button>
          )}
        />
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => (
            <Card key={task.id} className={`px-5 py-4 flex items-center gap-4 group hover:shadow-sm transition-all ${task.status === 'COMPLETED' ? 'opacity-60' : ''}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className={`text-sm font-medium text-gray-900 ${task.status === 'COMPLETED' ? 'line-through text-gray-400' : ''}`}>
                    {task.name}
                  </p>
                </div>
                {task.description && <p className="text-xs text-gray-400 truncate">{task.description}</p>}
                <div className="flex items-center gap-3 mt-1">
                  <Link to={`/projects/${task.project?.id}`} className="text-xs text-indigo-500 hover:underline">
                    {task.project?.name}
                  </Link>
                  {task.dueDate && <span className="text-xs text-gray-400">Due {format(new Date(task.dueDate), 'MMM d')}</span>}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <Badge color={priorityBadgeColor(task.priority)}>{task.priority}</Badge>
                <Badge color={statusBadgeColor(task.status)}>{formatStatus(task.status)}</Badge>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setEditTask(task)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button onClick={() => setDeleteId(task.id)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="text-sm text-gray-600">Page {page} of {pagination.totalPages}</span>
          <Button variant="secondary" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="New Task">
        <TaskForm onSubmit={handleCreate} loading={createTask.isPending} onClose={() => setShowCreate(false)} projects={projects} />
      </Modal>

      <Modal isOpen={!!editTask} onClose={() => setEditTask(null)} title="Edit Task">
        {editTask && (
          <TaskForm
            onSubmit={handleUpdate}
            defaultValues={{
              ...editTask,
              dueDate: editTask.dueDate ? format(new Date(editTask.dueDate), 'yyyy-MM-dd') : '',
            }}
            loading={updateTask.isPending}
            onClose={() => setEditTask(null)}
            projects={projects}
          />
        )}
      </Modal>

      <ConfirmModal
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        loading={deleteTask.isPending}
        title="Delete Task"
        message="This will permanently delete this task."
      />
    </div>
  );
}
