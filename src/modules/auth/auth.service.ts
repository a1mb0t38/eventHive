import type { Response } from "express";
import { pool } from "../../db";
import type { IUser } from "./auth.interface";
import bcrypt from "bcrypt"


const signUpUser = async(payload: IUser) =>{
    const {name, email, password, role} = payload

    const hashPassword = await bcrypt.hash(password, 10)


    const result = await pool.query(`
        INSERT INTO users(name,email,password,role) VALUES ($1,$2,$3,COALESCE($4, 'attendee')) RETURNING *
        
        `,[name, email, hashPassword, role],)

        delete result.rows[0].password

        return result
}

export const authService ={
    signUpUser
}