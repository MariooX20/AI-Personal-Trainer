import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Landing from './pages/Landing'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './lib/AuthContext'

// Code splitting with React.lazy for optimized performance & minimal initial bundle
const Login = lazy(() => import('./pages/Auth').then(m => ({ default: m.Login })))
const Signup = lazy(() => import('./pages/Auth').then(m => ({ default: m.Signup })))
const ForgotPassword = lazy(() => import('./pages/Auth').then(m => ({ default: m.ForgotPassword })))
const UpdatePassword = lazy(() => import('./pages/Auth').then(m => ({ default: m.UpdatePassword })))
const Onboarding = lazy(() => import('./pages/Onboarding'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Workout = lazy(() => import('./pages/Workout'))
const Nutrition = lazy(() => import('./pages/Nutrition'))
const Tracker = lazy(() => import('./pages/Tracker'))
const Progress = lazy(() => import('./pages/Progress'))

function LoadingFallback() {
  return (
    <div className="grid min-h-[50vh] place-items-center text-mist">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-lime" />
    </div>
  )
}

function PublicOnly({ children }){
  const { session, loading } = useAuth()
  if(loading) return null
  return session ? <Navigate to="/app" replace/> : children
}

export default function App(){
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Routes>
        <Route path="/" element={<Landing/>}/>
        <Route path="/login" element={<PublicOnly><Login/></PublicOnly>}/>
        <Route path="/signup" element={<PublicOnly><Signup/></PublicOnly>}/>
        <Route path="/forgot-password" element={<ForgotPassword/>}/>
        <Route path="/update-password" element={<UpdatePassword/>}/>
        <Route path="/onboarding" element={<ProtectedRoute><Onboarding/></ProtectedRoute>}/>
        <Route path="/app" element={<ProtectedRoute><AppLayout/></ProtectedRoute>}>
          <Route index element={<Dashboard/>}/>
          <Route path="workout" element={<Workout/>}/>
          <Route path="nutrition" element={<Nutrition/>}/>
          <Route path="tracker" element={<Tracker/>}/>
          <Route path="progress" element={<Progress/>}/>
        </Route>
        <Route path="*" element={<Landing/>}/>
      </Routes>
    </Suspense>
  )
}
