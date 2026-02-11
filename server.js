require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;

// ================= CREATE UPLOADS FOLDER =================
const uploadDir = './uploads';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// ================= MIDDLEWARE =================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '.')));
app.use('/uploads', express.static('uploads'));

// ================= MONGODB CONNECTION =================
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch(err => console.error('❌ MongoDB Error:', err.message));

// ================= SCHEMAS =================
const User = mongoose.model('User', new mongoose.Schema({
    name: String,
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    joined: { type: Date, default: Date.now }
}));

const Material = mongoose.model('Material', new mongoose.Schema({
    title: String,
    type: String,
    semester: String,
    subject: String,
    description: String,
    fileName: String,
    filePath: String,
    uploadedAt: { type: Date, default: Date.now }
}));

// ================= MULTER CONFIG =================
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// ================= ROUTES =================

// 🔐 LOGIN
app.post('/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email });
        if (user && user.password === password) {
            return res.status(200).json({ success: true, message: "Login successful!" });
        }
        res.status(401).json({ success: false, message: "Invalid email or password" });
    } catch {
        res.status(500).json({ success: false, message: "Server error" });
    }
});

// 📤 UPLOAD MATERIAL
app.post('/upload-material', upload.single('file'), async (req, res) => {
    try {
        const { title, type, semester, subject, description } = req.body;
        const newMaterial = new Material({
            title, type, semester, subject, description,
            fileName: req.file.filename,
            filePath: req.file.path
        });
        await newMaterial.save();
        res.status(201).json({ message: "Material uploaded" });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// 📚 FETCH MATERIALS
app.get('/materials', async (req, res) => {
    try {
        const materials = await Material.find().sort({ uploadedAt: -1 });
        res.json(materials);
    } catch {
        res.status(500).json({ message: "Error fetching materials" });
    }
});

// 👤 ADD USER
app.post('/users', async (req, res) => {
    try {
        const newUser = new User(req.body);
        await newUser.save();
        res.status(201).json(newUser);
    } catch {
        res.status(400).json({ message: "Email already exists" });
    }
});

// 👥 GET ALL USERS  ⭐ THIS FIXES YOUR TABLE
app.get('/users', async (req, res) => {
    try {
        const users = await User.find().sort({ joined: -1 });
        res.json(users);
    } catch {
        res.status(500).json({ message: "Error fetching users" });
    }
});

// ✏️ UPDATE USER
app.put('/users/:id', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            { name, email, password },
            { new: true }
        );
        res.json(updatedUser);
    } catch {
        res.status(400).json({ message: "Error updating user" });
    }
});

// 🗑 DELETE USER
app.delete('/users/:id', async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: "User deleted" });
    } catch {
        res.status(400).json({ message: "Error deleting user" });
    }
});

// ================= START SERVER =================
app.listen(PORT, () => console.log(`🚀 Backend running at http://localhost:${PORT}`));
