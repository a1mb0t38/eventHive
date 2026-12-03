import { pool } from "../../db";
import type { IBooking } from "./booking.interface";

export class HttpError extends Error {
    statusCode: number;
    constructor(statusCode: number, message: string){
        super(message)
        this.statusCode = statusCode
    }
}

const bookingIntoDb =async ({event_id, tickets_booked, attendee_id}: IBooking) => {
    const client = await pool.connect()

    try{
        await client.query("BEGIN")
        const eventResult =await client.query(`
        SELECT * FROM events WHERE id = $1 FOR UPDATE
        
        `,[event_id])

    if(eventResult.rows.length === 0){
        throw new HttpError(404, "Event not found")
    }

    const event = eventResult.rows[0]

    if(event.organizer_id === attendee_id){
        throw new HttpError(403, "Organizer cannot book their own event")
    }

    if(event.available_seats < tickets_booked){
        throw new HttpError(400, " insufficient seats available")
    }

    if(new Date(event.date) < new Date()){
        throw new HttpError(400, "Event has already passed")
    }

    //decrementing seat
    await client.query(`
        UPDATE events
        SET available_seats = available_seats - $1, updated_at = NOW()
        WHERE id = $2
        
        `,[tickets_booked, event_id])

    const bookingResult = await client.query(`
        INSERT INTO bookings(event_id, attendee_id, tickets_booked, total_price, status)
        VALUES ($1, $2, $3, $4::numeric * $3::int, 'confirmed') RETURNING *
        
        `, [event_id, attendee_id, tickets_booked, event.price])
    await client.query("COMMIT")
    return bookingResult.rows[0]
    }catch(error: any){
        await client.query("ROLLBACK")
        throw error
    }finally{
        client.release()
    }

}

export const bookingService = {
    bookingIntoDb
}