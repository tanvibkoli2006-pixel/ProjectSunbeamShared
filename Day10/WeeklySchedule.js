const express = require('express')
const db = require('./db')
const { success, error } = require('./util')
const { authenticate } = require('./auth')

const router = express.Router()


// POST: Add weekly schedule
router.post('/add', authenticate, async (req, res) => {

    const connection = await db.getConnection()

    try {
        const {
            courseId,
            moduleId,
            startDate,
            endDate,
            workingDays,
            sessions,
            createdBy
        } = req.body

        if (!courseId || !moduleId || !startDate || !endDate ||
            !Array.isArray(workingDays) || !Array.isArray(sessions) ||
            workingDays.length === 0 || sessions.length === 0 || !createdBy) {
            return res.json(error("Please provide all required schedule details"))
        }

        if (new Date(startDate) > new Date(endDate)) {
            return res.json(error("End date must be after start date"))
        }

        await connection.beginTransaction()

        const [course] = await connection.execute(
            "SELECT course_id FROM courses WHERE course_id = ?",
            [courseId]
        )

        const [module] = await connection.execute(
            "SELECT module_id FROM module WHERE module_id = ? AND course_id = ?",
            [moduleId, courseId]
        )

        if (!course[0] || !module[0]) {
            await connection.rollback()
            return res.json(error("Invalid course or module"))
        }

        const allowedDays = [
            'monday', 'tuesday', 'wednesday',
            'thursday', 'friday', 'saturday', 'sunday'
        ]

        if (!workingDays.every(day => allowedDays.includes(day))) {
            await connection.rollback()
            return res.json(error("Invalid working day"))
        }

        const currentDate = new Date(startDate + 'T00:00:00Z')
        const lastDate = new Date(endDate + 'T00:00:00Z')

        let scheduleCount = 0
        let scheduleIds = []

        while (currentDate <= lastDate) {

            const day = currentDate.toLocaleDateString('en-US', {
                weekday: 'long',
                timeZone: 'UTC'
            }).toLowerCase()

            if (workingDays.includes(day)) {

                for (const session of sessions) {

                    const {
                        staffId,
                        startTime,
                        endTime,
                        sessionType,
                        topic
                    } = session

                    if (!staffId || !startTime || !endTime || !topic ||
                        !['Lab', 'Lecture'].includes(sessionType) ||
                        startTime >= endTime) {
                        throw new Error("Invalid session details")
                    }

                    const [staff] = await connection.execute(
                        `SELECT user_id FROM users
                         WHERE user_id = ? AND role = 'Teacher'
                         AND status = 'Completed'`,
                        [staffId]
                    )

                    if (!staff[0]) {
                        throw new Error("Invalid or inactive teacher ID: " + staffId)
                    }

                    const sql = `
                        INSERT INTO schedules
                        (course_id, module_id, staff_id, schedule_date,
                         start_time, end_time, session_type, topic,
                         status, created_by, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, CURRENT_TIMESTAMP)
                    `

                    const [rows] = await connection.execute(sql, [
                        courseId,
                        moduleId,
                        staffId,
                        currentDate.toISOString().split('T')[0],
                        startTime,
                        endTime,
                        sessionType,
                        topic,
                        createdBy
                    ])

                    scheduleIds.push(rows.insertId)
                    scheduleCount++
                }
            }

            currentDate.setUTCDate(currentDate.getUTCDate() + 1)
        }

        if (scheduleCount === 0) {
            throw new Error("No schedules generated. Check working days and date range.")
        }

        await connection.commit()

        res.json(success({
            scheduleIds,
            scheduleCount,
            message: "Weekly schedule created successfully"
        }))
    }
    catch (err) {
        await connection.rollback()
        res.json(error(err.message))
    }
    finally {
        connection.release()
    }
})


// GET: Get all schedules
router.get('/weekly/all', authenticate, async (req, res) => {

    const sql = `
        SELECT s.*, c.course_name, m.module_name, u.name AS staff_name
        FROM schedules s
        LEFT JOIN courses c ON s.course_id = c.course_id
        LEFT JOIN module m ON s.module_id = m.module_id
        LEFT JOIN users u ON s.staff_id = u.user_id
        ORDER BY s.schedule_date, s.start_time
    `

    const [rows] = await db.execute(sql)

    res.json(success(rows))
})


// GET: Get schedule by ID
router.get('/weekly/:weeklyScheduleId', authenticate, async (req, res) => {

    const sql = `
        SELECT s.*, c.course_name, m.module_name, u.name AS staff_name
        FROM schedules s
        LEFT JOIN courses c ON s.course_id = c.course_id
        LEFT JOIN module m ON s.module_id = m.module_id
        LEFT JOIN users u ON s.staff_id = u.user_id
        WHERE s.schedule_id = ?
    `

    const [rows] = await db.execute(sql, [
        req.params.weeklyScheduleId
    ])

    if (rows[0]) {
        res.json(success(rows[0]))
    }
    else {
        res.json(error("Schedule for provided ID is not found"))
    }
})


// PUT: Update individual schedule
router.put('/weekly/:weeklyScheduleId', authenticate, async (req, res) => {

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

    const connection = await db.getConnection()

    try {
        await connection.beginTransaction()

        const [existing] = await connection.execute(
            "SELECT schedule_id FROM schedules WHERE schedule_id = ?",
            [req.params.weeklyScheduleId]
        )

        if (!existing[0]) {
            await connection.rollback()
            return res.json(error("Schedule is not found"))
        }

        const [logs] = await connection.execute(
            "SELECT log_id FROM teaching_logs WHERE schedule_id = ?",
            [req.params.weeklyScheduleId]
        )

        if (logs.length > 0) {
            await connection.rollback()
            return res.json(error("Schedule cannot be updated because teaching log exists"))
        }

        if (!courseId || !moduleId || !staffId || !scheduleDate ||
            !startTime || !endTime || !topic ||
            !['Lab', 'Lecture'].includes(sessionType) ||
            startTime >= endTime) {
            await connection.rollback()
            return res.json(error("Invalid schedule details"))
        }

        const [module] = await connection.execute(
            "SELECT module_id FROM module WHERE module_id = ? AND course_id = ?",
            [moduleId, courseId]
        )

        const [staff] = await connection.execute(
            `SELECT user_id FROM users
             WHERE user_id = ? AND role = 'Teacher'
             AND status = 'Completed'`,
            [staffId]
        )

        if (!module[0] || !staff[0]) {
            await connection.rollback()
            return res.json(error("Invalid module or teacher"))
        }

        const sql = `
            UPDATE schedules
            SET course_id = ?, module_id = ?, staff_id = ?,
                schedule_date = ?, start_time = ?, end_time = ?,
                session_type = ?, topic = ?
            WHERE schedule_id = ?
        `

        await connection.execute(sql, [
            courseId,
            moduleId,
            staffId,
            scheduleDate,
            startTime,
            endTime,
            sessionType,
            topic,
            req.params.weeklyScheduleId
        ])

        await connection.commit()

        res.json(success("Schedule updated successfully"))
    }
    catch (err) {
        await connection.rollback()
        res.json(error(err.message))
    }
    finally {
        connection.release()
    }
})


// DELETE: Delete individual schedule
router.delete('/weekly/:weeklyScheduleId', authenticate, async (req, res) => {

    const connection = await db.getConnection()

    try {
        await connection.beginTransaction()

        const [existing] = await connection.execute(
            "SELECT schedule_id FROM schedules WHERE schedule_id = ?",
            [req.params.weeklyScheduleId]
        )

        if (!existing[0]) {
            await connection.rollback()
            return res.json(error("Schedule is not found"))
        }

        const [logs] = await connection.execute(
            "SELECT log_id FROM teaching_logs WHERE schedule_id = ?",
            [req.params.weeklyScheduleId]
        )

        if (logs.length > 0) {
            await connection.rollback()
            return res.json(error("Schedule cannot be deleted because teaching log exists"))
        }

        await connection.execute(
            "DELETE FROM schedules WHERE schedule_id = ?",
            [req.params.weeklyScheduleId]
        )

        await connection.commit()

        res.json(success("Schedule deleted successfully"))
    }
    catch (err) {
        await connection.rollback()
        res.json(error(err.message))
    }
    finally {
        connection.release()
    }
})

module.exports = router