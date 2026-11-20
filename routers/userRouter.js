import express from "express";
import { 
    changePassword, 
    updateUserData, 
    createUser, 
    getUserData, 
    loginUser, 
    googleLogin,
    getAllUsers,
    toggleBlockUser,
    toggleAdminRole 
} from "../controllers/userController.js";

const userRouter = express.Router();

userRouter.get("/", getAllUsers);
userRouter.post("/", createUser);
userRouter.post("/login", loginUser);
userRouter.get("/me", getUserData);
userRouter.put("/", updateUserData);
userRouter.put("/password", changePassword);
userRouter.post("/google-login", googleLogin);
userRouter.patch("/:id/block", toggleBlockUser);
userRouter.put("/:id/block", toggleBlockUser);
userRouter.patch("/:id/role", toggleAdminRole);
userRouter.put("/:id/role", toggleAdminRole);

export default userRouter;