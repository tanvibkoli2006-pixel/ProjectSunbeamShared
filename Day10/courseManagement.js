
const express = require('express')
const db = require('./db')
const { success, error } = require('./util')
const { authenticate } = require('./auth')

const router = express.Router()


// POST: Add Weekly Schedule
router.post('/add', authenticate, async (req, res) => {

    const {courseId,moduleId,startDate,endDate,workingDays,sessions} = req.body

    if (req.user.role !== 'Technical Lead') {
        return res.json(error("Only Technical Lead can create schedule"))
    }

    if (!courseId || !moduleId || !startDate || !endDate ||
        !workingDays || !sessions ||
        workingDays.length === 0 || sessions.length === 0) {
        return res.json(error("Please provide all required details"))
    }

    if (startDate > endDate) {
        return res.json(error("End date must be greater than start date"))
    }

    const validDays = [
        'monday', 'tuesday', 'wednesday',
        'thursday', 'friday', 'saturday', 'sunday'
    ]

    const days = workingDays.map(day => day.toLowerCase())

    if (!days.every(day => validDays.includes(day))) {
        return res.json(error("Invalid working days"))
    }

    const [course] = await db.execute(
        "SELECT course_id FROM courses WHERE course_id = ?",
        [courseId]
    )

    if (course.length === 0) {
        return res.json(error("Course not found"))
    }

    const [module] = await db.execute(
        "SELECT module_id FROM module WHERE module_id = ? AND course_id = ?",
        [moduleId, courseId]
    )

    if (module.length === 0) {
        return res.json(error("Module not found for this course"))
    }

    for (const session of sessions) {

        if (!session.staffId || !session.startTime ||
            !session.endTime || !session.topic ||
            !['Lab', 'Lecture'].includes(session.sessionType) ||
            session.startTime >= session.endTime) {
            return res.json(error("Invalid session details"))
        }

        const [teacher] = await db.execute(
            `SELECT user_id FROM users
             WHERE user_id = ?
             AND role = 'Teacher'
             AND status = 'Completed'`,
            [session.staffId]
        )

        if (teacher.length === 0) {
            return res.json(error("Invalid or inactive teacher"))
        }
    }

    let currentDate = new Date(startDate + 'T00:00:00Z')
    const lastDate = new Date(endDate + 'T00:00:00Z')

    let scheduleIds = []

    while (currentDate <= lastDate) {

        const scheduleDate = currentDate.toISOString().split('T')[0]

        const day = currentDate.toLocaleDateString('en-US', {
            weekday: 'long',
            timeZone: 'UTC'
        }).toLowerCase()

        if (days.includes(day)) {

            for (const session of sessions) {

                const [conflict] = await db.execute(
                    `SELECT schedule_id FROM schedules
                     WHERE staff_id = ?
                     AND schedule_date = ?
                     AND start_time < ?
                     AND end_time > ?`,
                    [
                        session.staffId,
                        scheduleDate,
                        session.endTime,
                        session.startTime
                    ]
                )

                if (conflict.length > 0) {
                    return res.json(error(
                        "Teacher already has a schedule during this time on " + scheduleDate
                    ))
                }

                const sql = `
                    INSERT INTO schedules
                    (course_id, module_id, staff_id, schedule_date,
                     start_time, end_time, session_type, topic,
                     status, created_by, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, CURRENT_TIMESTAMP)
                `

                const [result] = await db.execute(sql, [
                    courseId,
                    moduleId,
                    session.staffId,
                    scheduleDate,
                    session.startTime,
                    session.endTime,
                    session.sessionType,
                    session.topic,
                    req.user.id
                ])

                scheduleIds.push(result.insertId)
            }
        }

        currentDate.setUTCDate(currentDate.getUTCDate() + 1)
    }

    if (scheduleIds.length === 0) {
        return res.json(error("No schedules generated"))
    }

    res.json(success({
        message: "Weekly schedule added successfully",
        scheduleCount: scheduleIds.length,
        scheduleIds: scheduleIds
    }))
})


// GET: Display All Schedules
router.get('/all', authenticate, async (req, res) => {

    const sql = `
        SELECT s.*, c.course_name, m.module_name, u.name AS staff_name
        FROM schedules s
        LEFT JOIN courses c ON s.course_id = c.course_id
        LEFT JOIN module m ON s.module_id = m.module_id
        LEFT JOIN users u ON s.staff_id = u.user_id
        ORDER BY s.schedule_date, s.start_time
    `

    const [rows] = await db.execute(sql)

    if (rows.length > 0) {
        res.json(success(rows))
    }
    else {
        res.json(error("No schedules found"))
    }
})


// GET: Display Schedule By ID
router.get('/:scheduleid', authenticate, async (req, res) => {

    const sql = `
        SELECT s.*, c.course_name, m.module_name, u.name AS staff_name
        FROM schedules s
        LEFT JOIN courses c ON s.course_id = c.course_id
        LEFT JOIN module m ON s.module_id = m.module_id
        LEFT JOIN users u ON s.staff_id = u.user_id
        WHERE s.schedule_id = ?
    `

    const [rows] = await db.execute(sql, [req.params.scheduleid])

    if (rows.length > 0) {
        res.json(success(rows[0]))
    }
    else {
        res.json(error("Schedule not found"))
    }
})


// PUT: Update Schedule
router.put('/:scheduleid', authenticate, async (req, res) => {

    const {
        courseId,
        moduleId,
        staffId,
        scheduleDate,
        startTime,
        endTime,
        sessionType,
        topic
    } = req.body

    const [existing] = await db.execute(
        "SELECT schedule_id FROM schedules WHERE schedule_id = ?",
        [req.params.scheduleid]
    )

    if (existing.length === 0) {
        return res.json(error("Schedule not found"))
    }

    const [logs] = await db.execute(
        "SELECT log_id FROM teaching_logs WHERE schedule_id = ?",
        [req.params.scheduleid]
    )

    if (logs.length > 0) {
        return res.json(error("Schedule cannot be updated because teaching log exists"))
    }

    if (!courseId || !moduleId || !staffId || !scheduleDate ||
        !startTime || !endTime || !topic ||
        !['Lab', 'Lecture'].includes(sessionType) ||
        startTime >= endTime) {
        return res.json(error("Invalid schedule details"))
    }

    const [module] = await db.execute(
        "SELECT module_id FROM module WHERE module_id = ? AND course_id = ?",
        [moduleId, courseId]
    )

    const [teacher] = await db.execute(
        `SELECT user_id FROM users
         WHERE user_id = ?
         AND role = 'Teacher'
         AND status = 'Completed'`,
        [staffId]
    )

    if (module.length === 0 || teacher.length === 0) {
        return res.json(error("Invalid module or teacher"))
    }

    const [conflict] = await db.execute(
        `SELECT schedule_id FROM schedules
         WHERE staff_id = ?
         AND schedule_date = ?
         AND schedule_id != ?
         AND start_time < ?
         AND end_time > ?`,
        [
            staffId,
            scheduleDate,
            req.params.scheduleid,
            endTime,
            startTime
        ]
    )

    if (conflict.length > 0) {
        return res.json(error("Teacher already has a schedule during this time"))
    }

    const sql = `
        UPDATE schedules
        SET course_id = ?, module_id = ?, staff_id = ?,
            schedule_date = ?, start_time = ?, end_time = ?,
            session_type = ?, topic = ?
        WHERE schedule_id = ?
    `

    const [result] = await db.execute(sql, [
        courseId,
        moduleId,
        staffId,
        scheduleDate,
        startTime,
        endTime,
        sessionType,
        topic,
        req.params.scheduleid
    ])

    if (result.affectedRows > 0) {
        res.json(success("Schedule updated successfully"))
    }
    else {
        res.json(error("Schedule not updated"))
    }
})


// DELETE: Delete Schedule
router.delete('/:scheduleid', authenticate, async (req, res) => {

    const [existing] = await db.execute(
        "SELECT schedule_id FROM schedules WHERE schedule_id = ?",
        [req.params.scheduleid]
    )

    if (existing.length === 0) {
        return res.json(error("Schedule not found"))
    }

    const [logs] = await db.execute(
        "SELECT log_id FROM teaching_logs WHERE schedule_id = ?",
        [req.params.scheduleid]
    )

    if (logs.length > 0) {
        return res.json(error("Schedule cannot be deleted because teaching log exists"))
    }

    const [result] = await db.execute(
        "DELETE FROM schedules WHERE schedule_id = ?",
        [req.params.scheduleid]
    )

    if (result.affectedRows > 0) {
        res.json(success("Schedule deleted successfully"))
    }
    else {
        res.json(error("Schedule not deleted"))
    }
})


module.exports = router
