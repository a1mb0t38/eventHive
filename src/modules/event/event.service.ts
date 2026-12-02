import { pool } from "../../db";
import type { IEvent } from "./event.interface";


const eventIntoDb =async (payload: IEvent & { organizer_id: number }) => {
    const { title, description, category, date, location, total_seats, price, organizer_id } = payload

    const event = await pool.query(`
        INSERT INTO events(title, description, category, date, location, total_seats, available_seats, price, organizer_id) VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8) RETURNING *
        `,[title, description, category, date, location, total_seats, price, organizer_id])

        return event
}

const getAllEventsFromDb = () => {
    const events = pool.query(`
        SELECT * FROM events
        `)
    return events
}

export const eventService = {
    eventIntoDb,
    getAllEventsFromDb
}