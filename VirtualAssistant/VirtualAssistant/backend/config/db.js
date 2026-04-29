import mongoose from "mongoose"

const connectDb = async () => {
    try{
        await mongoose.connect(process.env.ATLAS_URL)
        console.log("db connected")
    } catch (error) {
        console.log(error)
    }
}

export default connectDb

