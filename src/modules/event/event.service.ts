import { pool } from "../../db";
import type { IEvent } from "./event.interface";


const eventIntoDb =async (payload: IEvent & { organizer_id: number }) => {
    const { title, description, category, date, location, total_seats, price, organizer_id } = payload

    const event = await pool.query(`
        INSERT INTO events(title, description, category, date, location, total_seats, available_seats, price, organizer_id) VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8) RETURNING *
        `,[title, description, category, date, location, total_seats, price, organizer_id])

        return event
}

const getAllEventsFromDb =async () => {
    const events = await pool.query(`
        SELECT * FROM events
        `)
    return events
}

const getEventByIdFromDb = async (id: number) => {
    const result = await pool.query(`
        SELECT e.id, e.title, e.description, e.category, e.date, e.location, e.total_seats, e.available_seats, e.price, e.organizer_id,
        json_build_object(
        'id', u.id,
        'name', u.name,
        'email', u.email
        ) AS organizer,
         e.created_at, e.updated_at
         FROM events e
         JOIN users u ON u.id = e.organizer_id
         WHERE e.id = $1

        `,[id])
        return result.rows[0] ?? null
}

export const eventService = {
    eventIntoDb,
    getAllEventsFromDb,
    getEventByIdFromDb
}