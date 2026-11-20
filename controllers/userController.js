import User from "../models/user.js"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import dotenv from "dotenv"
import axios from "axios"
dotenv.config()

export async function createUser(req, res) {

    try {
        const { email, password, firstName, lastName } = req.body

        if (!email || !password || !firstName || !lastName) {
            return res.status(400).json({
                message: "Email, password, first name, and last name are required"
            })
        }

        const passwordHash = bcrypt.hashSync(password, 10)

        const newUser = new User({
            email: email,
            firstName: firstName,
            lastName: lastName,
            password: passwordHash
        })

        await newUser.save()

        return res.json({
            message: "User created successfully"
        })
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email already exists"
            })
        }

        return res.status(500).json(
            {
                message: "Error creating user"
            }
        )
    }
}

export async function loginUser(req, res) {
    //req.body.email
    //req.body.password

    try {
        const logedUser = await User.findOne({
            email: req.body.email
        })

        if (!logedUser) {
            return res.status(404).json({
                message: "User not Found"
            })
        }

        if (!req.body.password) {
            return res.status(400).json({
                message: "Password is required"
            })
        }

        const isPasswordCorrect = bcrypt.compareSync(req.body.password, logedUser.password)

        if (isPasswordCorrect) {
            if (logedUser.isBlocked) {
                return res.status(403).json({
                    message: "Your account has been blocked. Please contact support."
                })
            }

            const payload = {
                _id: logedUser._id,
                email: logedUser.email,
                firstName: logedUser.firstName,
                lastName: logedUser.lastName,
                isAdmin: logedUser.isAdmin,
                isBlocked: logedUser.isBlocked,
                isEmailVerified: logedUser.isEmailVerified,
                profilePicture: logedUser.profilePicture
            }

            const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "48h" })

            return res.json({
                token: token,
                isAdmin: logedUser.isAdmin
            })
        } else {
            return res.status(401).json({
                message: "Invalid Password"
            })
        }
    } catch (error) {
        return res.status(500).json(
            {
                message: "Error logging in"
            }
        )
    }
}

export async function getUserData(req, res) {
    if (req.user == null) {
        res.status(401).json({
            message: "Unauthorized"
        })
    } else {
        res.json(req.user)
    }
}

export async function updateUserData(req, res) {
    if (req.user == null) {
        res.status(401).json({
            message: "Unauthorized"
        })
    } else {
        try {
            await User.findOneAndUpdate(
                { email: req.user.email },
                { firstName: req.body.firstName, lastName: req.body.lastName, profilePicture: req.body.profilePicture }
            )
            const updatedUser = await User.findOne({ email: req.user.email })
            const token = jwt.sign({
                email: updatedUser.email,
                firstName: updatedUser.firstName,
                lastName: updatedUser.lastName,
                isAdmin: updatedUser.isAdmin,
                isBlocked: updatedUser.isBlocked,
                isEmailVerified: updatedUser.isEmailVerified,
                profilePicture: updatedUser.profilePicture
            }, process.env.JWT_SECRET, { expiresIn: "48h" })

            res.json({
                message: "User data updated successfully",
                token: token
            })
        } catch (error) {
            res.status(500).json({
                message: "Error updating user data"
            })
        }
    }
}

export async function changePassword(req, res) {
    if (req.user == null) {
        res.status(401).json({
            message: "Unauthorized"
        })
    }
    try {
        const hashedPassword = bcrypt.hashSync(req.body.newPassword, 10)
        await User.findOneAndUpdate(
            { email: req.user.email },
            { password: hashedPassword }
        )
        res.json({
            message: "Password changed successfully"
        })
    } catch (error) {
        res.status(500).json({
            message: "Error changing password"
        })
    }
}

export async function googleLogin(req, res) {
    const accessToken = req.body.token

    //google validate
    try {
        const response = await axios.get("https://www.googleapis.com/oauth2/v3/userinfo", {
            headers: {
                Authorization: "Bearer " + accessToken
            }
        })
        console.log(response.data)

        const user = await User.findOne(
            { email: response.data.email }
        )
        if (user == null) {
            // Guard against Google accounts that have no family_name set
            const newUser = new User({
                email: response.data.email,
                firstName: response.data.given_name,
                lastName: response.data.family_name || response.data.given_name,
                password: "googlelogin",
                isEmailVerified: true,
                profilePicture: response.data.picture
            })
            await newUser.save()

            // Bug fix: was incorrectly using `updatedUser` (never defined here).
            // Correctly sign the token using `newUser` instead.
            const token = jwt.sign({
                email: newUser.email,
                firstName: newUser.firstName,
                lastName: newUser.lastName,
                isAdmin: newUser.isAdmin,
                isBlocked: newUser.isBlocked,
                isEmailVerified: newUser.isEmailVerified,
                profilePicture: newUser.profilePicture
            },
                process.env.JWT_SECRET,
                { expiresIn: "48h" })

            res.json({
                message: "User created successfully",
                token: token,
                isAdmin: false
            })

        }
        else {
            if (user.isBlocked) {
                return res.status(403).json({
                    message: "Your account has been blocked. Please contact support."
                })
            }

            const token = jwt.sign({
                _id: user._id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                isAdmin: user.isAdmin,
                isBlocked: user.isBlocked,
                isEmailVerified: user.isEmailVerified,
                profilePicture: user.profilePicture
            },
                process.env.JWT_SECRET,
                { expiresIn: "48h" })

            res.json({
                message: "Login successful",
                token: token,
                isAdmin: user.isAdmin
            })
        }
    } catch (error) {
        res.status(500).json({
            message: "Error validating Google token"
        })
    }
}

export async function getAllUsers(req, res) {
    if (!isAdmin(req)) {
        return res.status(403).json({
            message: "Access Denied, Admins Only"
        });
    }

    try {
        const users = await User.find().select("-password").sort({ _id: -1 });
        return res.status(200).json(users);
    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch users",
            error: error.message
        });
    }
}

export async function toggleBlockUser(req, res) {
    if (!isAdmin(req)) {
        return res.status(403).json({
            message: "Access Denied, Admins Only"
        });
    }

    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // Prevent admin from blocking their own account
        const isSelf = (req.user?._id && user._id.toString() === req.user._id.toString()) ||
                       (req.user?.email && user.email.toLowerCase() === req.user.email.toLowerCase());

        if (isSelf) {
            return res.status(400).json({
                message: "You cannot block your own account"
            });
        }

        user.isBlocked = !user.isBlocked;
        await user.save();

        return res.status(200).json({
            message: `User account ${user.isBlocked ? "blocked" : "unblocked"} successfully`,
            user: {
                _id: user._id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                isAdmin: user.isAdmin,
                isBlocked: user.isBlocked,
                isEmailVerified: user.isEmailVerified,
                profilePicture: user.profilePicture
            }
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to update block status",
            error: error.message
        });
    }
}

export async function toggleAdminRole(req, res) {
    if (!isAdmin(req)) {
        return res.status(403).json({
            message: "Access Denied, Admins Only"
        });
    }

    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // Prevent admin from removing their own admin privileges
        const isSelf = (req.user?._id && user._id.toString() === req.user._id.toString()) ||
                       (req.user?.email && user.email.toLowerCase() === req.user.email.toLowerCase());

        if (isSelf && user.isAdmin) {
            return res.status(400).json({
                message: "You cannot remove your own admin privileges"
            });
        }

        user.isAdmin = !user.isAdmin;
        await user.save();

        return res.status(200).json({
            message: `User role updated to ${user.isAdmin ? "Admin" : "Customer"}`,
            user: {
                _id: user._id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                isAdmin: user.isAdmin,
                isBlocked: user.isBlocked,
                isEmailVerified: user.isEmailVerified,
                profilePicture: user.profilePicture
            }
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to update user role",
            error: error.message
        });
    }
}



export default function isAdmin(req) {
    if (req.user == null) {
        return false
    }
    if (req.user.isAdmin) {
        return true
    } else {
        return false
    }
}