const jwt= require('jsonwebtoken')
require('dotenv').config()
const {success, error }= require('./util')

const authenticate = (req, res,next )=> {
    const token=req.headers.authorization?.split(" ")[1]
    // console.log(token)
    // console.log("request header: "+req.headers)
    // console.log("request.header.authorization:"+req.headers.authorization)
    if(!token){
       return  res.json(error("Invalid token"))
    }
    req.user = jwt.verify(token, process.env.SECRET_KEY)

    console.log("new req:", req.url, " by user ", req.user)

    next()
}

module.exports={ authenticate }