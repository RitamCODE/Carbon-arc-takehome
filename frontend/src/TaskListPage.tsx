import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

type Task = { id: number; title: string; completed: boolean; created_at: string }

export default function TaskListPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0 })
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [newTitle, setNewTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const token = localStorage.getItem('token')
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }

  async function loadData() {
    setLoading(true)
    setError('')
    try {
      const [tasksRes, statsRes] = await Promise.all([
        fetch(`http://localhost:3001/tasks?page=${page}`, { headers }),
        fetch(`http://localhost:3001/tasks/stats`, { headers })
      ])
      if (tasksRes.status === 401 || statsRes.status === 401) {
        localStorage.removeItem('token'); navigate('/login'); return
      }
      const tasksData = await tasksRes.json()
      setTasks(tasksData.items)
      setTotalPages(tasksData.total_pages)
      setStats(await statsRes.json())
    } catch {
      setError('Could not load tasks')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [page])

  async function addTask(e: React.FormEvent) {
    e.preventDefault()
    if (!newTitle.trim()) return
    await fetch('http://localhost:3001/tasks', { method: 'POST', headers, body: JSON.stringify({ title: newTitle }) })
    setNewTitle('')
    loadData()
  }

  async function toggleComplete(task: Task) {
    await fetch(`http://localhost:3001/tasks/${task.id}/complete`, {
      method: 'PUT', headers, body: JSON.stringify({ completed: !task.completed })
    })
    loadData()
  }

  async function editTask(task: Task) {
    const newTitleVal = window.prompt('Edit title', task.title)
    if (newTitleVal && newTitleVal.trim()) {
      await fetch(`http://localhost:3001/tasks/${task.id}`, { method: 'PUT', headers, body: JSON.stringify({ title: newTitleVal }) })
      loadData()
    }
  }

  async function deleteTask(id: number) {
    await fetch(`http://localhost:3001/tasks/${id}`, { method: 'DELETE', headers })
    loadData()
  }

  if (loading) return <p>Loading...</p>
  if (error) return <p style={{ color: 'red' }}>{error}</p>

  return (
    <div style={{ maxWidth: 600, margin: '40px auto', fontFamily: 'sans-serif' }}>
      <h2>Tasks</h2>
      <p>Total: {stats.total} | Completed: {stats.completed} | Pending: {stats.pending}</p>

      <form onSubmit={addTask}>
        <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="New task title" />
        <button type="submit">Add</button>
      </form>

      <ul>
        {tasks.map(task => (
          <li key={task.id}>
            <input type="checkbox" checked={task.completed} onChange={() => toggleComplete(task)} />
            <span
              style={{ textDecoration: task.completed ? 'line-through' : 'none', cursor: 'pointer', marginLeft: 8 }}
              onClick={() => navigate(`/tasks/${task.id}`)}
            >{task.title}</span>
            <button onClick={() => editTask(task)} style={{ marginLeft: 8 }}>Edit</button>
            <button onClick={() => deleteTask(task.id)} style={{ marginLeft: 8 }}>Delete</button>
          </li>
        ))}
      </ul>

      <div>
        <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
        <span style={{ margin: '0 10px' }}>Page {page} of {totalPages}</span>
        <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
      </div>
    </div>
  )
}