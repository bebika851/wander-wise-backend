import { Router } from "express";
import { createUserValidator } from "../validators/user.js";
import { login, register } from "../services/auth.js";

const router = Router();

router.post("/register", createUserValidator, async (req, res, next) => {
  try {
    const user = await register(req.body);
    res.status(201).json(user);
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const user = await login(req.body);
    res.status(200).json(user);
  } catch (error) {
    next(error);
  }
});

export default router;

/*import {register} from "../services/auth.js"

export const registerHandler = async (req, res, next) =>{
  try {
    //extract user data from the request body
    const userData = req.body;

    //call existing serviice to create the user and generate atoken
    const token = await register(userData);

    //respond to the client with the token and  a 201 created status
    return res.status(201).json({
        success: true,

    })

  } catch (error) {
    
  }
}*/
