const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

dotenv.config();

const app = express();

// MIDDLEWARE
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// USER SCHEMA
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        select: false
    }
});

const User = mongoose.model("User", userSchema);

// BLOG SCHEMA
const blogSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    content: {
        type: String,
        required: true
    },
    author: {
        type: String,
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Blog = mongoose.model("Blog", blogSchema);

// HOME ROUTE
app.get("/", (req, res) => {
    res.send("BlogSphere server is running!");
});

// TEST ROUTE
app.get("/api", (req, res) => {
    res.json({
        message: "BlogSphere API is working!"
    });
});

// JWT AUTHENTICATION MIDDLEWARE
function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Access denied. Please login."
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (error, decoded) => {
        if (error) {
            return res.status(403).json({
                message: "Invalid or expired token."
            });
        }

        req.userId = decoded.userId;
        next();
    });
}

// USER REGISTRATION
app.post("/api/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            name,
            email: normalizedEmail,
            password: hashedPassword
        });

        await newUser.save();

        res.status(201).json({
            message: "User registered successfully!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Registration failed",
            error: error.message
        });
    }
});

// USER LOGIN WITH JWT
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            { userId: user._id.toString() },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );
        console.log("JWT token generated:",
        Boolean(token));

        // SEND JWT TOKEN TO CLIENT
        return res.status(200).json({
            message: "Login successful!",
            token: token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed",
            error: error.message
        });
    }
});

// USER PROFILE - PROTECTED
app.get("/api/profile", authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json({
            id: user._id,
            name: user.name,
            email: user.email
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch profile",
            error: error.message
        });
    }
});

// MY BLOGS - DASHBOARD - PROTECTED
app.get("/api/my-blogs", authenticateToken, async (req, res) => {
    try {
        const blogs = await Blog.find({
            userId: req.userId
        }).sort({
            createdAt: -1
        });

        res.json(blogs);

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch your blogs",
            error: error.message
        });
    }
});

// CREATE BLOG - PROTECTED
app.post("/api/blogs", authenticateToken, async (req, res) => {
    try {
        const { title, content } = req.body;

        if (!title || !content) {
            return res.status(400).json({
                message: "Title and content are required"
            });
        }

        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const newBlog = new Blog({
            title,
            content,
            author: user.name,
            userId: user._id
        });

        await newBlog.save();

        res.status(201).json({
            message: "Blog created successfully!",
            blog: newBlog
        });

    } catch (error) {
        res.status(500).json({
            message: "Blog creation failed",
            error: error.message
        });
    }
});

// READ ALL BLOGS - PUBLIC
app.get("/api/blogs", async (req, res) => {
    try {
        const blogs = await Blog.find().sort({
            createdAt: -1
        });

        res.json(blogs);

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch blogs",
            error: error.message
        });
    }
});

// READ SINGLE BLOG - PUBLIC
app.get("/api/blogs/:id", async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);

        if (!blog) {
            return res.status(404).json({
                message: "Blog not found"
            });
        }

        res.json(blog);

    } catch (error) {
        res.status(400).json({
            message: "Invalid blog ID or unable to fetch blog"
        });
    }
});

// UPDATE BLOG - OWNER ONLY
app.put("/api/blogs/:id", authenticateToken, async (req, res) => {
    try {
        const { title, content } = req.body;

        if (!title || !content) {
            return res.status(400).json({
                message: "Title and content are required"
            });
        }

        const updatedBlog = await Blog.findOneAndUpdate(
            {
                _id: req.params.id,
                userId: req.userId
            },
            {
                title,
                content
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedBlog) {
            return res.status(404).json({
                message: "Blog not found or you are not its owner"
            });
        }

        res.json({
            message: "Blog updated successfully!",
            blog: updatedBlog
        });

    } catch (error) {
        res.status(400).json({
            message: "Blog update failed",
            error: error.message
        });
    }
});

// DELETE BLOG - OWNER ONLY
app.delete("/api/blogs/:id", authenticateToken, async (req, res) => {
    try {
        const deletedBlog = await Blog.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        });

        if (!deletedBlog) {
            return res.status(404).json({
                message: "Blog not found or you are not its owner"
            });
        }

        res.json({
            message: "Blog deleted successfully!",
            deletedBlog
        });

    } catch (error) {
        res.status(400).json({
            message: "Blog deletion failed",
            error: error.message
        });
    }
});

// LOGOUT
app.post("/api/logout", authenticateToken, (req, res) => {
    res.json({
        message: "Logout successful! Please remove your token."
    });
});

// START SERVER
const PORT = process.env.PORT || 3001;

async function startServer() {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI is missing from .env");
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing from .env");
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected successfully!");

        app.listen(PORT, () => {
            console.log(`BlogSphere server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:");
        console.error(error.message);
    }
}

startServer();