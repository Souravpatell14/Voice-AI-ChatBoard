import React from 'react'
import Card from '../components/Card'
import image from "../assets/image.png"
import authBg from "../assets/authBg.png"

function Customize() {
    return (
        <div className='w-full h-[100vh] bg-gradient-to-t from-[black] to-[#030353] flex justify-center items-center flex-col'>

            <h1 className='text-white text-2xl mb-6'>
                Choose Your Assistant
            </h1>

            <div className='w-[90%] max-w-[60%] flex justify-center items-center flex-wrap gap-[20px]'>

              {/* Card 1 */}
              <Card image={image} name="Sophia" />

              {/* Card 2 */}
              <Card image={authBg} name="Jarvis" />

            </div>
        </div>
    )
}

export default Customize