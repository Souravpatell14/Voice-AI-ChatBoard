// import React from 'react'

// function Card({image}) {
//   return (
//     <div className='w-[200px] h-[300px] bg-[#030353] border-2 border-[blue] rounded-2xl 
//     hover:shadow-blue-950 curser-cursor-pointer hover:border-4 hover:border-white'>
//         <img src={image} className='h-full object-cover'/>

//     </div>
//   )
// }

// export default Card

import React, { useContext } from 'react'
import { userDataContext } from '../context/UserContext'
import { useNavigate } from 'react-router-dom'

function Card({ image }) {

  const { userData, setUserData } = useContext(userDataContext)
  const navigate = useNavigate()

  const handleClick = () => {
    const updatedData = {
      ...userData,
      assistantImage: image,
      assistantName: "AI Assistant"
    }

    setUserData(updatedData)

    // 👉 navigate to home
    navigate("/")
  }

  return (
    <div
      onClick={handleClick}
      className="w-[200px] h-[250px] rounded-xl overflow-hidden cursor-pointer hover:scale-105 transition"
    >
      <img src={image} alt="assistant" className="w-full h-full object-cover" />
    </div>
  )
}

export default Card