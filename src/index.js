//require('dotenv').config({path:'./env'});

import dotenv from "dotenv";
import dns from "node:dns";
import connectDB from "./db/index.js";

dotenv.config({
    path: "./env"
});

dns.setServers(["8.8.8.8", "8.8.4.4"]);

connectDB();








/*
import express from "express"
const app = express()

;(async ()=>{
    try {
        await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)

        app.on("error",(error)=>{//deal with error of our backend application
            console.log("Error",error);
            throw(error);
        })

        app.listen(process.env.PORT,()=>{
            console.log(`app is listening on port ${process.env.PORT}`)
        })
    } 
    catch (error) {
        console.log("ERROR:",error);
    }
})()

*/