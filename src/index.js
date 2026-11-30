//require('dotenv').config({path:'./env'});

import dotenv from "dotenv";
import dns from "node:dns";
import connectDB from "./db/index.js";
import { app } from "./app.js";

dotenv.config({
    path: "./env"
});

dns.setServers(["8.8.8.8", "8.8.4.4"]);

connectDB()
.then(()=>{
    const server=app.listen(process.env.PORT || 8000,()=>{
        console.log(`server is listening at port ${process.env.PORT}`);
    })

    server.on("error",(error)=>{
        console.log("Error:",error);
        throw(error);
    })
})
.catch((error)=>{
    console.log("MongoDB connection failed !!!",error);
})
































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