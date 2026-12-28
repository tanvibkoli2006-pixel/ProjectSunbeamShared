const express=require('express')
const db=require('./db')
const { success,error } = require('./util')
const jwt=require('jsonwebtoken')
require('dotenv').config()

const router=express.Router()

router.get('/', async(req,res) =>{
    const sql="SELECT * FROM users"
    const [rows]=await db.execute(sql)
        res.json(success(rows))
})

router.get("/:userid", async (req, res) => {
    const sql = "SELECT * FROM users WHERE user_id=?"
    const [rows] = await db.execute(sql, [req.params.userid])
    if(rows[0])
        res.json(success(rows[0]))
    else
        res.json(error("User not found"))
})

router.post("/", async (req, res) => {
    const sql = "INSERT INTO users(name, email, password, phone, designation, role, status) VALUES (?, ?, ?, ?,?,?,?)"
    const {name, email, password, phone, designation, role, status} = req.body
    const [result] = await db.execute(sql, [name, email, password, phone, designation, role, status])
    if(result.affectedRows === 1)
        res.json(success({user_id:result.insertId, name,email,password, phone, designation, role, status}))
    else
        res.json(error("User Not Saved"))
})

router.post("/signin",async (req,res) => {
    const sql="SELECT * FROM users WHERE email=?"
    const {email, password}= req.body
    const [rows]=await db.execute(sql,[email])
    if(rows.length==0){
        return res.json(error("Invalid username or password"))
    }
    user= rows[0]
    if(user.password===password){
        const token=jwt.sign({id : user.id, role : user.role}, process.env.SECRET_KEY)
        res.json(success({token, id: user.user_id, role:user.role, email:user.email}))
    }
    else{
        res.json(error("Invalid username or password"))
    }
})

router.put("/:userid", async (req, res) => {
    const sql = "UPDATE users SET name=?, email=?, password=?, role=? WHERE user_id=?"
    const {name, email, password, role} = req.body
    const [result] = await db.execute(sql, [name, email, password, role, req.params.userid])
        res.json(success({count: result.affectedRows}))
})

router.patch("/:userid/changerole/:newrole", async (req, res) => {
    const sql = "UPDATE users SET role=? WHERE user_id=?"
    const [result] = await db.execute(sql, [req.params.newrole, req.params.userid])
        res.json(success({count : result.affectedRows}))
})

router.delete("/:userid", async (req, res) => {
    const sql = "DELETE FROM users WHERE user_id=?"
    const [result] = await db.execute(sql, [req.params.userid])
        res.json(success({count : result.affectedRows}))
})

module.exports=router