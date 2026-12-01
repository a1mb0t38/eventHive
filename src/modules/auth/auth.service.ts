import type { Response } from "express";
import { pool } from "../../db";
import type { IUser } from "./auth.interface";
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import config from "../../config"


export class authError extends Error {}

const signUpUser = async(payload: IUser) =>{
    const {name, email, password, role} = payload

    const hashPassword = await bcrypt.hash(password, 10)


    const result = await pool.query(`
        INSERT INTO users(name,email,password,role) VALUES ($1,$2,$3,COALESCE($4, 'attendee')) RETURNING *
        
        `,[name, email, hashPassword, role],)

        delete result.rows[0].password

        return result
}

const loginUser = async(payload: { email: string, password: string}) =>{
    const {email, password} = payload

    const user = await pool.query(`
        SELECT * FROM users WHERE email = $1
        
        `, [email])
        if(user.rowCount === 0){
            throw new authError("Invalid email or password")
        }

        const matchPassword = await bcrypt.compare(password, user.rows[0].password)
        if(!matchPassword){
            throw new authError("Invalid email or password")
        }

        const jwtPayload = {
            id: user.rows[0].id,
            name: user.rows[0].name,
            email: user.rows[0].email,
            role: user.rows[0].role
        }

        const token = await jwt.sign(jwtPayload, config.jwt_secret, {expiresIn: "1h"})

        delete user.rows[0].password
        delete user.rows[0].created_at
        delete user.rows[0].updated_at        

        return {token, user: user.rows[0]}
}

export const authService ={
    signUpUser,
    loginUser
}