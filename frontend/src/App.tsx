import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from './LoginPage'
import TaskListPage from './TaskListPage'
import TaskDetailPage from './TaskDetailPage'

export default function App() {
  const token = localStorage.getItem('token')
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={token ? <TaskListPage /> : <Navigate to="/login" />} />
        <Route path="/tasks/:id" element={token ? <TaskDetailPage /> : <Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  )
}