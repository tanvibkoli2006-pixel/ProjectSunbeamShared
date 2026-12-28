const express = require('express')
const dotenv = require('dotenv')
dotenv.config()
const userRouter=require('./users')
const moduleRouter= require('./module')
const coursesRouter=require('./courseManagement')
const WeeklyScheduleRouter= require('./WeeklySchedule')

const app = express()
app.use(express.json())
app.use('/users',userRouter)
app.use('/module',moduleRouter)
app.use('/course',coursesRouter)
app.use('/weekly',WeeklyScheduleRouter)

app.use((err, req, res, next) => {
    console.log("ERROR:", err)
    res.json(error(err.message))
})

app.listen(process.env.PORT, (err) => {
    console.log(`server started at port ${process.env.PORT}`)
})