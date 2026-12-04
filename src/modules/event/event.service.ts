import { pool } from "../../db";
import { HttpError } from "../booking/booking.service";
import type { IEvent, UpdateEvent } from "./event.interface";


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

const updateEventIntoDb = async(event_id: number, user_id: number, payload: UpdateEvent) =>{
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const eventResult = await client.query(`
            SELECT * FROM events WHERE id = $1 FOR UPDATE
            `,[event_id])
        
        if(eventResult.rows.length === 0){
            throw new HttpError(404, "Event not found")
        }

        const event = eventResult.rows[0]

        if(event.organizer_id !== user_id){
            throw new HttpError(403, "You are not allowd to update this event")
        }

        const allowedFields = [
            "title",
            "description",
            "category",
            "date",
            "location",
            "total_seats",
            "price",
        ] as const

        const setClauses: string[] =[]
        const value : any = []
        let index = 1

        for(const field of allowedFields){
            if(payload[field] !== undefined){
                setClauses.push(`${field} = $${index}`)
                value.push(payload[field])
                index++
            }
        }

        if(payload.total_seats !== undefined){
            const soldResult = await client.query(`
                SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
                FROM  bookings
                WHERE event_id = $1 AND status = 'confirmed'
                `,[event_id])
        

        const sold = soldResult.rows[0].sold

        const newAvailable = payload.total_seats - sold

        if(newAvailable < 0){
            throw new HttpError(400, "total seats cannot be lower than tickets already sold")
        }

        setClauses.push(`available_seats = $${index}`)
        value.push(newAvailable)
        index++
    }

    setClauses.push(`updated_at = NOW()`)

    value.push(event_id)
    const update = await client.query(`
        UPDATE events SET ${setClauses.join(", ")} WHERE id = $${index} RETURNING *
        `,value)
    
    await client.query("COMMIT")
    return  update.rows[0]

    } catch (error: any) {
        await client.query("ROLLBACK")
        throw error
    }finally{
        client.release()
    }
}

const deleteEventFromDb =async (event_id: number, user_id:number) =>{
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const eventResult = await client.query(`
            SELECT * FROM events WHERE id = $1 FOR UPDATE
            `,[event_id])
            
        if(eventResult.rows.length === 0){
            throw new HttpError(404, "Event not found")
        }

        const event = eventResult.rows[0]

        if(event.organizer_id !== user_id){
            throw new HttpError(403, "You are not allowd to delete this event")
        }

        const confirmedResult = await client.query(`
            SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1
            `,[event_id])

        if(confirmedResult.rows.length > 0){
            throw new HttpError(400, "cannot delete and event that has comfirmed event")
        }

        await client.query(`
            DELETE FROM events WHERE id = $1
            `,[event_id])


        await client.query("COMMIT")


    } catch (error: any) {
        await client.query("ROLLBACK")
        throw error
    }finally{
        client.release()
    }
}

export const eventService = {
    eventIntoDb,
    getAllEventsFromDb,
    getEventByIdFromDb,
    updateEventIntoDb,
    deleteEventFromDb
}