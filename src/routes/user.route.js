import { Router } from "express";
import * as authController from  "../controller/auth.controller.js"


const authRoute=Router();

//POST api/auth/register -> User is register on this API
authRoute.post("/register",authController.register);

//POST api/auth/login -> User is Login on this API
authRoute.post("/login",authController.login)

//GET api/auth/get-me -> server identify the user and give them there data from server

authRoute.get("/get-me",authController.getMe)

//GET api/auth/referesh-token
authRoute.get("/refereshToken",authController.refreshToken)

//GET api/auth/logout
authRoute.get("/logout",authController.logout);

//GET api/auth/logoutAll
authRoute.get("/logoutAll",authController.logoutAll)

export default authRoute;