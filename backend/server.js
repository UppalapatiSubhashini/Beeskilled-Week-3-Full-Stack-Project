const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

const User = mongoose.model("User", new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String
}));

const Task = mongoose.model("Task", new mongoose.Schema({
  userId: mongoose.Schema.Types.ObjectId,
  title: String,
  completed: { type: Boolean, default: false }
}));

function auth(req, res, next) {
  try {
    const token = req.headers.authorization.split(" ")[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Unauthorized" });
  }
}

app.post("/register", async (req, res) => {
  const password = await bcrypt.hash(req.body.password, 10);
  await User.create({ ...req.body, password });
  res.json({ message: "Registered successfully" });
});

app.post("/login", async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user || !await bcrypt.compare(req.body.password, user.password))
    return res.status(401).json({ message: "Invalid credentials" });

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
  res.json({ token });
});

app.get("/tasks", auth, async (req, res) => {
  res.json(await Task.find({ userId: req.user.id }));
});

app.post("/tasks", auth, async (req, res) => {
  res.json(await Task.create({ ...req.body, userId: req.user.id }));
});

app.put("/tasks/:id", auth, async (req, res) => {
  res.json(await Task.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    req.body, { new: true }
  ));
});

app.delete("/tasks/:id", auth, async (req, res) => {
  await Task.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  res.json({ message: "Task deleted" });
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

app.post("/upload", auth, upload.single("image"), (req, res) => {
  res.json({ image: "/uploads/" + req.file.filename });
});

app.listen(5003, () => console.log("Backend running on port 5003"));