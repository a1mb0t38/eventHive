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

const getUserBookings =async (req: Request, res: Response) =>{
    try {
        const bookings = await bookingService.getUserBookingsFromDb(req.user?.id)
        return res.status(200).json({
            success: true,
            message: "Bookings retrieved successfully",
            data: bookings
        })
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: "internal server error"
        })
    }
}

const cancelBooking = async(req: Request, res: Response) =>{
    try {
        const  booking_id = Number(req.params.id)
        const booking = await bookingService.cancelBookingIntoDb(booking_id, req.user?.id)

        return res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: booking
        })
    } catch (error: any) {
        if(error instanceof HttpError){
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            })
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

export const bookingController = {
    eventBooking,
    getUserBookings,
    cancelBooking
}