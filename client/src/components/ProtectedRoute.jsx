import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
export default function ProtectedRoute({ children }){
  const { session, loading } = useAuth()
  if(loading) return <div className="grid min-h-screen place-items-center text-mist">…</div>
  return session ? children : <Navigate to="/login" replace/>
}
