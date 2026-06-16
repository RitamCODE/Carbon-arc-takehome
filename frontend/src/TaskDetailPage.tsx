import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

type Task = { id: number; title: string; completed: boolean; created_at: string }
type ActivityEntry = { timestamp: string; action: string; old_value: any; new_value: any }

export default function TaskDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [task, setTask] = useState<Task | null>(null)
  const [activity, setActivity] = useState<ActivityEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const token = localStorage.getItem('token')
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }

  async function loadData() {
    setLoading(true)
    setError('')
    try {
      const [taskRes, activityRes] = await Promise.all([
        fetch(`http://localhost:3001/tasks/${id}`, { headers }),
        fetch(`http://localhost:3001/tasks/${id}/activity`, { headers })
      ])
      if (taskRes.status === 401) { localStorage.removeItem('token'); navigate('/login'); return }
      if (taskRes.status === 404) { setError('Task not found'); setLoading(false); return }
      setTask(await taskRes.json())
      setActivity(await activityRes.json())
    } catch {
      setError('Could not load task')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [id])

  async function toggleComplete() {
    if (!task) return
    await fetch(`http://localhost:3001/tasks/${task.id}/complete`, {
      method: 'PUT', headers, body: JSON.stringify({ completed: !task.completed })
    })
    loadData()
  }

  async function editTitle() {
    if (!task) return
    const newTitle = window.prompt('Edit title', task.title)
    if (newTitle && newTitle.trim()) {
      await fetch(`http://localhost:3001/tasks/${task.id}`, { method: 'PUT', headers, body: JSON.stringify({ title: newTitle }) })
      loadData()
    }
  }

  async function deleteTask() {
    if (!task) return
    await fetch(`http://localhost:3001/tasks/${task.id}`, { method: 'DELETE', headers })
    navigate('/')
  }

  if (loading) return <p>Loading...</p>
  if (error) return <p style={{ color: 'red' }}>{error}</p>
  if (!task) return null

  return (
    <div style={{ maxWidth: 600, margin: '40px auto', fontFamily: 'sans-serif' }}>
      <button onClick={() => navigate('/')}>&larr; Back</button>
      <h2>{task.title}</h2>
      <p>Status: {task.completed ? 'Completed' : 'Pending'}</p>
      <p>Created: {new Date(task.created_at).toLocaleString()}</p>

      <button onClick={editTitle}>Edit Title</button>{' '}
      <button onClick={toggleComplete}>{task.completed ? 'Mark Pending' : 'Mark Complete'}</button>{' '}
      <button onClick={deleteTask}>Delete</button>

      <h3>Activity Log</h3>
      <ul>
        {activity.map((entry, i) => (
          <li key={i}>{new Date(entry.timestamp).toLocaleString()} — {entry.action}: {String(entry.old_value)} → {String(entry.new_value)}</li>
        ))}
      </ul>
    </div>
  )
}