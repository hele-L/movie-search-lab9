/* ======================================================
    Lab 10 - server.js starter
====================================================== */

// ==========================================
// 1. Imports, middleware, and file paths
// ==========================================

require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const session = require("express-session");
const cors = require("cors");

const User = require("./models/User");
const WatchlistItem = require("./models/WatchlistItem");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true,
  }),
);

app.set("trust proxy", 1);
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 2,
      httpOnly: true,
      sameSite: "lax",
      secure: "auto",
    },
  }),
);

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("Connected to MongoDB Atlas"))
  .catch((error) => console.error("MongoDB connection error:", error));

// ==========================================
// 2. Helper Functions
// ==========================================

function isValidUsername(username) {
  return typeof username === "string" && /^[A-Za-z0-9]{3,20}$/.test(username);
}

function isValidPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 6 &&
    /[A-Za-z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

function requireLogin(req, res, next) {
  if (!req.session.username) {
    return res.status(401).json({ message: "You must log in first." });
  }
  next();
}

// ==========================================
// 3. Auth routes
// ==========================================

app.get("/api/health", (req, res) => {
  res.json({ message: "API is running" });
});

app.post("/api/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    // TODO 1:
    // Validate missing fields.
    // Validate username and password with the helper functions.

    if (!username || !password) {
      return res
        .status(400)
        .json({ message: "username and password are required" });
    }
    if (!isValidUsername(username)) {
      return res.status(400).json({
        message: "user name is 3-20 characters with numbers and letters",
      });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({
        message:
          "Password must be 6 or more characters with at least a number and a letter",
      });
    }

    // TODO 2:
    // Check whether the username already exists using User.findOne(...).
    // If it exists, return status 400.
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: "Username already exist" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // TODO 3:
    // Create the new user document with User.create({ username, passwordHash }).
    await User.create({ username, passwordHash });

    res.status(201).json({ message: "Registration successful." });
  } catch (error) {
    res.status(500).json({ message: "Server error during registration." });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    // TODO 4:
    // Validate missing fields.
    if (!username || !password) {
      return res
        .status(400)
        .json({ message: "username and password are required" });
    }

    // TODO 5:
    // Find the user with User.findOne({ username }).
    // If no user is found, return status 401.
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: "Invalid username or password." });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    // TODO 6:
    // If the password does not match, return status 401.
    // If it does match, set req.session.username = username.
    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid password" });
    }
    req.session.username = username;

    res.json({ message: "Login successful.", username });
  } catch (error) {
    res.status(500).json({ message: "Server error during login." });
  }
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ message: "Logout successful." });
  });
});

app.get("/api/me", (req, res) => {
  if (!req.session.username) {
    return res.status(401).json({ message: "Not logged in." });
  }

  res.json({ username: req.session.username });
});

// ==========================================
// 4. Watchlist routes
// ==========================================

app.get("/api/watchlist", requireLogin, async (req, res) => {
  try {
    // TODO 7:
    // Use WatchlistItem.find({ username: req.session.username })
    // and sort by newest first with .sort({ createdAt: -1 }).
    const items = await WatchlistItem.find({
      username: req.session.username,
    }).sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: "Server error while reading watchlist." });
  }
});

app.post("/api/watchlist", requireLogin, async (req, res) => {
  try {
    const username = req.session.username;
    const movie = req.body;

    // TODO 8:
    // Validate that movie.imdbID and movie.Title exist.
    if (!movie.imdbID || !movie.Title) {
      return res
        .status(400)
        .json({ message: "Movie imdbID and Title are required." });
    }

    // TODO 9:
    // Check for a duplicate with
    // WatchlistItem.findOne({ username, imdbID: movie.imdbID }).
    // If it already exists, return status 400.
    const existing = await WatchlistItem.findOne({
      username,
      imdbID: movie.imdbID,
    });

    if (existing) {
      return res.status(400).json({ message: "Movie already in watchlist" });
    }

    // TODO 10:
    // Create the new watchlist item with WatchlistItem.create(...).
    await WatchlistItem.create({
      username,
      imdbID: movie.imdbID,
      Title: movie.Title,
      Year: movie.Year,
      Type: movie.Type,
      Poster: movie.Poster,
    });

    res.status(201).json({ message: "Movie added to watchlist." });
  } catch (error) {
    res.status(500).json({ message: "Server error while adding movie." });
  }
});

app.delete("/api/watchlist/:imdbID", requireLogin, async (req, res) => {
  try {
    const username = req.session.username;
    const imdbID = req.params.imdbID;

    // TODO 11:
    // Remove the item with
    // WatchlistItem.findOneAndDelete({ username, imdbID }).
    await WatchlistItem.findOneAndDelete({ username, imdbID });

    res.json({ message: "Movie removed from watchlist." });
  } catch (error) {
    res.status(500).json({ message: "Server error while removing movie." });
  }
});

// ==========================================
// 5. Report routes
// ==========================================

app.get("/api/report/recent", requireLogin, async (req, res) => {
  // TODO 12:
  // All saved movies for the logged-in user, newest first. Use req.session.username to provide logged in user
  const movies = await WatchlistItem.find({
    username: req.session.username,
  }).sort({ createdAt: -1 });
  res.json(movies);
});

app.get("/api/report/search", requireLogin, async (req, res) => {
  const title = req.query.title || "";

  const movies = await WatchlistItem.find({
    username: req.session.username,
    Title: { $regex: title, $options: "i" },
  }).sort({ Title: 1 });

  res.json(movies);
});

app.get("/api/report/year/:year", requireLogin, async (req, res) => {
  const movies = await WatchlistItem.find({
    username: req.session.username,
    Year: req.params.year,
  }).sort({ Title: 1 });

  res.json(movies);
});

app.get("/api/report/count", requireLogin, async (req, res) => {
  // TODO 13:
  // Number of saved movies for the logged-in user. Use req.session.username to provide logged in user. Use countDocuments() to calculate this.
  const count = await WatchlistItem.countDocuments({
    username: req.session.username,
  });
  res.json({ count });
});


// ==========================================
//
// 6. Serve built React app in production
//
// ==========================================

const fs = require("fs");
const path = require("path");
const clientDistPath = path.join(__dirname, "..", "client", "dist");
if (fs.existsSync(clientDistPath) && process.env.MODE === "production") {
  app.use(express.static(clientDistPath));
  app.use((req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
}


// ==========================================
// 6. Start the server
// ==========================================

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
