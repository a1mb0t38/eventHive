import { Router } from "express";
import { bookingController } from "./booking.controller";
import auth from "../../middleware/auth";


const router = Router()

router.post("/", auth("attendee", "organizer") ,bookingController.eventBooking)
router.get("/", auth("attendee", "organizer") ,bookingController.getUserBookings)

export const bookingRoute = router