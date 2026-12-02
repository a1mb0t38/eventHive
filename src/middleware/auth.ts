import type { NextFunction, Request, Response } from "express";
import type { Role } from "../types";
import jwt, { type JwtPayload } from 'jsonwebtoken';
import config from "../config";
import { pool } from "../db";


const auth = (...roles: Role[]) =>{
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const token = req.headers.authorization
            if(!token){
                return res.status(401).json({
                    success: false,
                    message: "missing/invalid token"
                })
            }
            const decode = jwt.verify(token as string, config.jwt_secret) as JwtPayload

            const user = await pool.query(`
                SELECT * FROM users WHERE email = $1
            `, [decode.email])

            if(user.rowCount === 0){
                return res.status(404).json({
                    success: false,
                    message: "user not found"
                })
            }

            if(roles.length && !roles.includes(user.rows[0].role)){
                return res.status(403).json({
                    success: false,
                    message: "caller is not an organizer"
                })
            }

            req.user = decode

            next()
        }catch (error: any){
            next(error)
        }
    }
}

export default auth;