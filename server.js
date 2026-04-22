import app from "./src/app.js";
import connectDB from "./src/config/database.js";
import authRoute from "./src/routes/user.route.js";



//Call Connect to DB
connectDB()

//Route
app.use("/api/auth",authRoute);

app.listen(8080,()=>{
    console.log("Server is Running on port")
})