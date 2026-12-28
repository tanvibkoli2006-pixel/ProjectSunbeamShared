const express=require('express')
const db=require('./db')
const {success, error}= require('./util')

const router=express.Router()

router.get('/',async(req, res)=> {
    const sql="SELECT * FROM module"
    const [rows]=await db.execute(sql)
    res.json(success(rows))
})

router.get('/:moduleid', async(req,res) => {
    const sql="SELECT * FROM module WHERE module_id =?"
    const [rows] = await db.execute(sql, [req.params.moduleid])
    if(rows[0]){
        res.json(success(rows[0]))
    }
    else{
        res.json(error("Module is not found for provided id"))
    }
})

router.post('/', async(req, res) => {
    const sql ="INSERT INTO module VALUES(?,?,?,?,?,?)"
    const [rows]=await db.execute(sql,[107,2,'Java','Introduction to Java and its features',15.00,'Completed'])
    if(rows.affectedRows === 1)
    {
            res.json(success({module_id: rows.insertId , course_id, module_name, description, planned_hours,status}))
    }
    else{
        res.json(error("Module is not inserted"))
    }
})

router.put('/:moduleid', async (req, res) => {
    const sql="UPDATE module SET module_name= ?, description=?, planned_hours=? WHERE module_id=? "
    const {module_name,description, planned_hours}= req.body
    const [rows]= await db.execute(sql,[module_name,description,planned_hours, req.params.moduleid])

    res.json(success({count:rows.affectedRows}))
})

router.patch('/:moduleid/changemodule_status/:newmodulestatus', async (req,res) => {
    const sql='UPDATE module SET status=? WHERE module_id=?'
    const [rows]=await db.execute(sql,[req.params.newmodulestatus, req.params.moduleid])

    res.json(success({count:rows.affectedRows}))
})

router.delete('/:moduleid', async(req, res) =>{
    const sql="DELETE FROM module WHERE module_id =?"
    const[row]=await db.execute(sql,[req.params.moduleid])
    if(row.affectedRows === 1)
        {
            res.json(success("Module deleted successfully"))
        }   
        else{
            res.json(error("Module is not deleted of given id"))
        } 
})

module.exports=router