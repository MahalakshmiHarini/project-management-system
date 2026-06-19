import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Edit, CheckSquare } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { useProject, useUpdateProject, useDeleteProject, useCreateTask, useUpdateTask, useDeleteTask } from '../hooks/useApi';
import {
  Button, Card, Badge, Spinner, EmptyState, Modal, ConfirmModal,
  Input, Select, Textarea, statusBadgeColor, priorityBadgeColor, formatStatus
} from '../components/ui/index.jsx';

const projectSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

const taskSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']),
  dueDate: z.string().optional(),
});

function TaskForm({ onSubmit, defaultValues, loading, onClose }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: defaultValues || { priority: 'MEDIUM', status: 'PENDING' },
  });
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input label="Task Name *" placeholder="e.g. Design mockups" error={errors.name?.message} {...register('name')} />
      <Textarea label="Description" placeholder="Task details..." {...register('description')} />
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

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [showEditProject, setShowEditProject] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [deleteProjectModal, setDeleteProjectModal] = useState(false);
  const [deleteTaskId, setDeleteTaskId] = useState(null);

  const { data: project, isLoading } = useProject(id);
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  if (isLoading) return <div className="flex justify-center py-16"><Spinner className="w-8 h-8" /></div>;
  if (!project) return <div className="text-center py-16 text-gray-500">Project not found.</div>;

  const handleUpdateProject = async (values) => {
    await updateProject.mutateAsync({ id, ...values });
    setShowEditProject(false);
  };

  const handleDeleteProject = async () => {
    await deleteProject.mutateAsync(id);
    navigate('/projects');
  };

  const handleCreateTask = async (values) => {
    await createTask.mutateAsync({ ...values, projectId: id });
    setShowCreateTask(false);
  };

  const handleUpdateTask = async (values) => {
    await updateTask.mutateAsync({ id: editTask.id, ...values, projectId: id });
    setEditTask(null);
  };

  const handleDeleteTask = async () => {
    await deleteTask.mutateAsync(deleteTaskId);
    setDeleteTaskId(null);
  };

  const handleToggleTaskComplete = async (task) => {
    const newStatus = task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    await updateTask.mutateAsync({ id: task.id, status: newStatus, projectId: id });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Back */}
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition">
        <ArrowLeft className="w-4 h-4" /> Back to Projects
      </Link>

      {/* Project header */}
      <Card className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <Badge color={statusBadgeColor(project.status)}>{formatStatus(project.status)}</Badge>
            </div>
            <h1 className="text-xl font-bold text-gray-900 mb-1">{project.name}</h1>
            {project.description && <p className="text-sm text-gray-500">{project.description}</p>}
            <div className="flex gap-4 mt-3 text-xs text-gray-500">
              {project.startDate && <span>Start: {format(new Date(project.startDate), 'MMM d, yyyy')}</span>}
              {project.endDate && <span>Due: {format(new Date(project.endDate), 'MMM d, yyyy')}</span>}
              <span>Created: {format(new Date(project.createdAt), 'MMM d, yyyy')}</span>
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Button variant="secondary" size="sm" onClick={() => setShowEditProject(true)}>
              <Edit className="w-4 h-4" /> Edit
            </Button>
            <Button variant="danger" size="sm" onClick={() => setDeleteProjectModal(true)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Task progress */}
        {project.tasks.length > 0 && (
          <div className="mt-5 pt-5 border-t border-gray-100">
            <div className="flex justify-between text-xs text-gray-500 mb-1.5">
              <span>Task progress</span>
              <span>{project.tasks.filter(t => t.status === 'COMPLETED').length}/{project.tasks.length}</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all"
                style={{ width: `${Math.round((project.tasks.filter(t => t.status === 'COMPLETED').length / project.tasks.length) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </Card>

      {/* Tasks */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-900">Tasks ({project.tasks.length})</h2>
          <Button size="sm" onClick={() => setShowCreateTask(true)}>
            <Plus className="w-4 h-4" /> Add Task
          </Button>
        </div>

        {project.tasks.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title="No tasks yet"
            description="Add your first task to this project."
            action={<Button size="sm" onClick={() => setShowCreateTask(true)}><Plus className="w-4 h-4" /> Add Task</Button>}
          />
        ) : (
          <div className="space-y-2">
            {project.tasks.map((task) => (
              <Card key={task.id} className={`px-4 py-3.5 flex items-center gap-4 group transition-opacity ${task.status === 'COMPLETED' ? 'opacity-60' : ''}`}>
                {/* Complete toggle */}
                <button
                  onClick={() => handleToggleTaskComplete(task)}
                  className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                    task.status === 'COMPLETED'
                      ? 'bg-green-500 border-green-500 text-white'
                      : 'border-gray-300 hover:border-indigo-400'
                  }`}
                >
                  {task.status === 'COMPLETED' && (
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium text-gray-900 ${task.status === 'COMPLETED' ? 'line-through text-gray-400' : ''}`}>
                    {task.name}
                  </p>
                  {task.description && <p className="text-xs text-gray-400 truncate">{task.description}</p>}
                  {task.dueDate && (
                    <p className="text-xs text-gray-400 mt-0.5">Due {format(new Date(task.dueDate), 'MMM d, yyyy')}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge color={priorityBadgeColor(task.priority)}>{task.priority}</Badge>
                  <Badge color={statusBadgeColor(task.status)}>{formatStatus(task.status)}</Badge>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setEditTask(task)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600">
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteTaskId(task.id)} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <Modal isOpen={showEditProject} onClose={() => setShowEditProject(false)} title="Edit Project">
        <TaskForm
          onSubmit={handleUpdateProject}
          loading={updateProject.isPending}
          onClose={() => setShowEditProject(false)}
        />
      </Modal>

      <Modal isOpen={showCreateTask} onClose={() => setShowCreateTask(false)} title="Add Task">
        <TaskForm onSubmit={handleCreateTask} loading={createTask.isPending} onClose={() => setShowCreateTask(false)} />
      </Modal>

      <Modal isOpen={!!editTask} onClose={() => setEditTask(null)} title="Edit Task">
        {editTask && (
          <TaskForm
            onSubmit={handleUpdateTask}
            defaultValues={{
              ...editTask,
              dueDate: editTask.dueDate ? format(new Date(editTask.dueDate), 'yyyy-MM-dd') : '',
            }}
            loading={updateTask.isPending}
            onClose={() => setEditTask(null)}
          />
        )}
      </Modal>

      <ConfirmModal
        isOpen={deleteProjectModal}
        onClose={() => setDeleteProjectModal(false)}
        onConfirm={handleDeleteProject}
        loading={deleteProject.isPending}
        title="Delete Project"
        message="This will permanently delete the project and all its tasks."
      />

      <ConfirmModal
        isOpen={!!deleteTaskId}
        onClose={() => setDeleteTaskId(null)}
        onConfirm={handleDeleteTask}
        loading={deleteTask.isPending}
        title="Delete Task"
        message="This will permanently delete this task."
      />
    </div>
  );
}
