import { BrowserRouter, Route, Routes } from 'react-router-dom'
import PlaceholderPage from './pages/PlaceholderPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<PlaceholderPage title="Login" route="/login" />} />
        <Route path="/signup" element={<PlaceholderPage title="Signup" route="/signup" />} />
        <Route path="/reset-password" element={<PlaceholderPage title="Reset Password" route="/reset-password" />} />
        <Route path="/" element={<PlaceholderPage title="Home" route="/" />} />
        <Route path="/attendance" element={<PlaceholderPage title="Attendance" route="/attendance" />} />
        <Route path="/academics" element={<PlaceholderPage title="Academics" route="/academics" />} />
        <Route path="/calendar" element={<PlaceholderPage title="Calendar" route="/calendar" />} />
        <Route path="/tasks" element={<PlaceholderPage title="Tasks" route="/tasks" />} />
        <Route path="/analytics" element={<PlaceholderPage title="Analytics" route="/analytics" />} />
        <Route path="/settings" element={<PlaceholderPage title="Settings" route="/settings" />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App