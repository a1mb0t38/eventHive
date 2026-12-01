import { Router } from "express";
import { authController } from "./auth.controller";


const router = Router()

router.post("/signup", authController.signUpUser)
router.post("/login", authController.loginUser)


export const userAuth = router