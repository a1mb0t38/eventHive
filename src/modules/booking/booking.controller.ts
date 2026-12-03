import type { Request, Response } from "express";
import { bookingService, HttpError } from "./booking.service";


const eventBooking =async (req: Request, res: Response) => {
    try{
        const {event_id, tickets_booked} = req.body
    const booking = await bookingService.bookingIntoDb({event_id, tickets_booked, attendee_id: req.user?.id})

    return res.status(201).json({
        success: true,
        message: "Tickets booked successfully",
        data: booking
    })
    }catch(error: any){
        if(error instanceof HttpError){
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            })
        }
        return res.status(500).json({
            success: false,
            message: "internal server error"
        })
    }
}

export const bookingController = {
    eventBooking
}