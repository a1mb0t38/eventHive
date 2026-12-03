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

const getUserBookingsFromDb =async (attendee_id: number) =>{
    const result = await pool.query(`
        SELECT
        b.id,
        b.tickets_booked,
        b.total_price,
        b.status,
        b.created_at,
        e.id AS event_id,
        e.title AS event_title,
        e.date AS event_date,
        e.location AS event_location

        FROM bookings b
        JOIN events e ON e.id = b.event_id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC, b.id DESC
        
        `,[attendee_id])
    
        return result.rows.map((row)=>({
            id: row.id,
            event: {
                id: row.event_id,
                title: row.event_title,
                date: row.event_date,
                location: row.event_location,
            },
            tickets_booked: row.tickets_booked,
            total_price: row.total_price,
            status: row.status,
            created_at: row.created_at,
        }))

}

const cancelBookingIntoDb =async (booking_id: number, user_id: number) =>{
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const bookingResult = await client.query(`
            SELECT * FROM bookings WHERE id=$1 FOR UPDATE
            
            `,[booking_id])

        if(bookingResult.rows.length === 0){
            throw new HttpError(404, "Booking not found")
        }

        const booking = bookingResult.rows[0]

        if(booking.attendee_id !== user_id){
            throw new HttpError(403, "You are not allowed to cancel this booking")
        }

        if(booking.status === "cancelled"){
            throw new HttpError(409, "Booking is already cancelled")
        }

        const eventResult = await client.query(`
            SELECT date FROM events WHERE id = $1 FOR UPDATE
            `,[booking.event_id])


        if(new Date(eventResult.rows[0].date) < new Date()){
            throw new HttpError(400, "Cannot cancel booking after the event started")
        }

        const updateBooking = await client.query(`
            UPDATE bookings
            SET status = 'cancelled', updated_at = NOW()
            WHERE id = $1 RETURNING *
            
            `,[booking_id])
        

        await client.query(`
            UPDATE events
            SET available_seats = available_seats + $1, updated_at = NOW()
            WHERE id = $2
            `,[booking.tickets_booked, booking.event_id])
        
        await client.query("COMMIT")
        return updateBooking.rows[0]

    } catch (error: any) {
        await client.query("ROLLBACK")
        throw error
    }finally{
        client.release()
    }
}

export const bookingService = {
    bookingIntoDb,
    getUserBookingsFromDb,
    cancelBookingIntoDb
}