import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { Toaster } from "@/components/ui/toaster"
import { Landing } from "@/pages/Landing"
import { Editor } from "@/pages/Editor"
import { Clips } from "@/pages/Clips"
import { Login } from "@/pages/Login"
import { Register } from "@/pages/Register"
import { useStore } from "@/store"
import { api } from "@/services/api"
import { useEffect } from "react"

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, token } = useStore()
  
  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')
    if (storedToken && storedUser && !token) {
      try {
        const userData = JSON.parse(storedUser)
        useStore.getState().setAuth(userData, storedToken)
      } catch {}
    }
  }, [token])
  
  if (!user) {
    return <Navigate to="/login" replace />
  }
  
  return <>{children}</>
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user } = useStore()
  
  if (user) {
    return <Navigate to="/editor" replace />
  }
  
  return <>{children}</>
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
      <Route path="/editor" element={<ProtectedRoute><Editor /></ProtectedRoute>} />
      <Route path="/clips" element={<ProtectedRoute><Clips /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
      <Toaster />
    </BrowserRouter>
  )
}

export default App