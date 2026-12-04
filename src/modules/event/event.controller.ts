import type { Request, Response } from "express";
import { eventService } from "./event.service";
import type { IEvent, UpdateEvent } from "./event.interface";
import { HttpError } from "../booking/booking.service";


const createEvent =async(req: Request, res: Response) => {
    try{
        const event = await eventService.eventIntoDb({...req.body, organizer_id: req.user!.id})

        return res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: event.rows[0]
        })
    }catch(error: any){
        return res.status(500).json({
            success: false,
            message: "Error creating event",
            data: error
        })
    }
}

const getAllEvents = async(req: Request, res: Response) =>{
    try{
        const events = await eventService.getAllEventsFromDb()
    return res.status(200).json({
        success: true,
        message: "Events retrieved successfully",
        data: events.rows
    })
    }catch(error: any){
        return res.status(500).json({
            success: false,
            message: "Error retrieving events"
        })
    }
}

const getEventById =async (req: Request, res: Response) =>{
    try{
        const event = await eventService.getEventByIdFromDb(Number(req.params.id))
    if(!event){
        return res.status(404).json({
            success: false,
            message: "Event not found"
        })
    }
    return res.status(200).json({
        success: true,
        message: "Event retrieved successfully",
        data: event
    })
    }catch(error: any){
        return res.status(500).json({
            success: false,
            message: "internal server error"
        })
    }
}

const updateEvent =async (req: Request, res: Response) =>{
    try {
        const event_id = Number(req.params.id)
        const {title, description, category, date, location, total_seats, price} = req.body
        const payload: UpdateEvent = {}

        if(title !== undefined){
            payload.title = title.trim()
        }
         if(description !== undefined){
            payload.description = description.trim()
        }
         if(category !== undefined){
            payload.category = category.trim()
        }
         if(date !== undefined){
            payload.date = date.trim()
        }
         if(location !== undefined){
            payload.location = location.trim()
        }
         if(total_seats !== undefined){
            payload.total_seats = total_seats
        } if(price !== undefined){
            payload.price = price
        }

        const event = await eventService.updateEventIntoDb(event_id, req.user?.id, payload)

        return res.status(200).json({
            success: true,
            message: "Event updated successfully",
            data: event
        })
    } catch (error: any) {
        if(error instanceof HttpError){
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            })
        }

        return res.status(500).json({
            succcess: false,
            message: "Interanl server error"
        })
    }
}

const deleteEvent =async (req: Request, res: Response) =>{
    try {
        const event_id = Number(req.params.id)
        await eventService.deleteEventFromDb(event_id, req.user?.id)
        return res.status(200).json({
            success: true,
            message: "Event deleted successfully",
            data: null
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


export const eventController = {
    createEvent,
    getAllEvents,
    getEventById,
    updateEvent,
    deleteEvent
}