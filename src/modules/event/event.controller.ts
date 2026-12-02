import type { Request, Response } from "express";
import { eventService } from "./event.service";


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

export const eventController = {
    createEvent,
    getAllEvents,
    getEventById
}