/* eslint-disable react-refresh/only-export-components */
import axios from "axios"
import React, { createContext, useState, useEffect } from "react"

export const userDataContext = createContext()

function UserContext({ children }) {

  const serverUrl = "http://localhost:5000"

  const [userData, setUserData] = useState(null)
  const [loading, setLoading] = useState(true)

  const handleCurrentUser = async () => {
    try {
      const result = await axios.get(`${serverUrl}/api/user/current`, {
        withCredentials: true
      })
      setUserData(result.data)
      console.log(result.data)
    } catch (error) {
      console.log(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    handleCurrentUser()
  }, [])

  const value = {
    serverUrl,
    userData,
    setUserData,
    loading
  }

  return (
    <userDataContext.Provider value={value}>
      {children}
    </userDataContext.Provider>
  )
}

export default UserContext;
