import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth";


const router = Router()

router.post("/", auth("organizer"), eventController.createEvent)
router.get("/", eventController.getAllEvents)
router.get("/:id", eventController.getEventById)
router.patch("/:id", auth("organizer"), eventController.updateEvent)

export const eventRoutes = router