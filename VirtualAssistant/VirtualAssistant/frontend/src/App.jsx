import React, { useContext } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import SignUp from './pages/SignUp'
import SignIn from './pages/SignIn'
import Home from './pages/Home'
import Customize from './pages/Customize'
import { userDataContext } from './context/UserContext'

function App() {
  const { userData, loading } = useContext(userDataContext) || {}

  if (loading) {
    return <div className="w-full h-screen bg-[#030353] flex items-center justify-center text-white text-2xl">Loading...</div>
  }

  return (
    <Routes>
      <Route path='/' element={userData ? ((userData?.assistantImage && userData?.assistantName)? <Home/> : <Navigate to={"/customize"}/>) : <Navigate to={"/signin"}/> }/>
      <Route path='/signup' element={!userData?<SignUp/> : <Navigate to={"/"}/>}/>
      <Route path='/signin' element={!userData?<SignIn/> : <Navigate to={"/"}/>}/>
      <Route path='/customize' element={userData?<Customize/>:<Navigate to={"/signin"}/>}/>
    </Routes>
  )
}

export default App

