import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth";


const router = Router()

router.post("/", auth("organizer"), eventController.createEvent)
router.get("/", eventController.getAllEvents)
router.get("/:id", eventController.getEventById)

export const eventRoutes = router