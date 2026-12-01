import type { Request, Response } from "express";
import { authError, authService } from "./auth.service";


const signUpUser =async (req: Request, res: Response) =>{
    try {
        const result = await authService.signUpUser(req.body)
        const {name, email, password, role} = req.body

         const errors: string[] = []

    if(typeof name !== "string" || !name.trim()){
        errors.push("name is required")
    }
    
    if(typeof email !== "string" || !email.trim()){
        errors.push("A valid email is required")
    }
    
    if(typeof password !== "string" || !password.trim()){
        errors.push("password is required")
    }

    if(errors.length > 0){
        return res.status(400).json({
            success: false,
            message: "validation failure"
        })
    }

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: result.rows[0]
        })
         
    } catch (error: any) {
        if(error.code === "23505"){
           return res.status(409).json({
                success: false,
                message: "Email already registered"
            })
        }
        res.status(500).json({
            success: false,
            message: error.message,
            data: error
        })
    }
}

const loginUser = async (req: Request, res: Response) => {
    try{
        const result = await authService.loginUser(req.body)

        const {email, password} = req.body

        const errors: string[] = []

        if(typeof email !== "string" || !email.trim()){
            errors.push("A valid email is required")
        }
        if(typeof password !== "string" || !password){
            errors.push("Password is required")
        }

        if(errors.length > 0){
            return res.status(400).json({
                success: false,
                message: "validation failure"
            })
        }

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: result
        })
    }catch(error: any){
        if(error instanceof authError
        ){
            return res.status(401).json({
                success: false,
                message: error.message
            })
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        })

    }
}

export const authController = {
    signUpUser,
    loginUser
}