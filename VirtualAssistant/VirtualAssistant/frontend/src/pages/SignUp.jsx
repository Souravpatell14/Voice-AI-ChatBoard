import React, { useContext, useState } from 'react'
import bg from "../assets/authBg.png"
import { IoIosEye, IoIosEyeOff } from "react-icons/io";
import { useNavigate } from "react-router-dom";
import { userDataContext } from '../context/UserContext';
import axios from "axios"

function SignUp() {
  const [showPassword, setShowPassword] = useState(false)
  const { serverUrl, setUserData } = useContext(userDataContext)
  const navigate = useNavigate();

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("")
    setLoading(true)

    try {
      const result = await axios.post(
        `${serverUrl}/api/auth/signup`,
        { name, email, password },
        { withCredentials: true }
      )

      setUserData(result.data)

      setLoading(false)
      navigate("/customize")

    } catch (err) {
      console.log(err)
      setLoading(false)
      setError(err.response?.data?.message || "Signup Failed")
    }
  }

  return (
    <div className='w-full h-[100vh] bg-cover flex justify-center items-center'
      style={{
        backgroundImage: `url(${bg})`,
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center"
      }}>

      <form
        onSubmit={handleSubmit}
        className='w-[90%] h-[520px] max-w-[400px] bg-[#0000003d] backdrop-blur-sm shadow-lg shadow-blue-950 flex flex-col items-center justify-center gap-[20px] px-[20px]'
      >

        <h1 className='text-white text-[25px] font-semibold mb-[20px] text-center'>
          Register to <span className='text-blue-400'>Virtual Assistant</span>
        </h1>

        <input
          type="text"
          placeholder='Enter your Name'
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className='w-full h-[60px] outline-none border-2 border-white bg-transparent text-white placeholder-gray-300 px-[20px] rounded-full text-[18px]'
        />

        <input
          type="email"
          placeholder='Enter your Email'
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className='w-full h-[60px] outline-none border-2 border-white bg-transparent text-white placeholder-gray-300 px-[20px] rounded-full text-[18px]'
        />

        <div className='w-full h-[60px] border-2 border-white bg-transparent text-white rounded-full text-[18px] relative'>

          <input
            type={showPassword ? "text" : "password"}
            placeholder='Password'
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className='w-full h-full rounded-full outline-none bg-transparent placeholder-gray-300 px-[20px] pr-[50px]'
          />

          {showPassword ? (
            <IoIosEyeOff
              className='absolute top-[18px] right-[20px] w-[25px] h-[25px] text-white cursor-pointer'
              onClick={() => setShowPassword(false)}
            />
          ) : (
            <IoIosEye
              className='absolute top-[18px] right-[20px] w-[25px] h-[25px] text-white cursor-pointer'
              onClick={() => setShowPassword(true)}
            />
          )}

        </div>

        {/* Error */}
        {error && <p className='text-red-500 text-sm'>* {error}</p>}

        {/* Button */}
        <button
          type="submit"
          disabled={loading}
          className={`min-w-[150px] h-[50px] rounded-full text-[18px] font-semibold transition 
          ${loading ? "bg-gray-400 cursor-not-allowed" : "bg-white hover:bg-gray-200 text-black"}`}
        >
          {loading ? "Loading..." : "Sign Up"}
        </button>

        <p className='text-white text-[14px]'>
          Already have an account?{" "}
          <span
            onClick={() => navigate("/signin")}
            className='text-blue-500 cursor-pointer hover:underline'
          >
            Sign In
          </span>
        </p>

      </form>

    </div>
  )
}

export default SignUp