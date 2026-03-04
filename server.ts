import express from "express";
import { createServer as createViteServer } from "vite";
import mongoose from "mongoose";
import * as dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Models
import { User } from "./src/models/User.js";
import { Machine } from "./src/models/Machine.js";
import { Booking } from "./src/models/Booking.js";
import { Review } from "./src/models/Review.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json());
  const PORT = 3000;

  // Initialize Database
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from .env file");
    }
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB Atlas");
  } catch (error) {
    console.error("MongoDB Connection Error:", error);
    process.exit(1);
  }

  // --- API Routes ---

  // Auth
  app.post("/api/auth/signup", async (req, res) => {
    const { name, email, password, role, id_proof, shop_credentials } = req.body;
    try {
      const is_approved = (role === 'RENTER' || role === 'ADMIN') ? 1 : 0;
      const user = await User.create({
        name, email, password, role, is_approved, id_proof, shop_credentials
      });
      res.json(user);
    } catch (e: any) {
      if (e.code === 11000) {
        res.status(400).json({ error: "Email already exists" });
      } else {
        res.status(500).json({ error: "Server error during signup" });
      }
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    try {
      const user = await User.findOne({ email, password });
      if (user) {
        res.json(user);
      } else {
        res.status(401).json({ error: "Invalid credentials" });
      }
    } catch (error) {
      res.status(500).json({ error: "Server error during login" });
    }
  });

  // Admin Routes
  app.get("/api/admin/pending-owners", async (req, res) => {
    try {
      const owners = await User.find({ role: 'OWNER', is_approved: 0 });
      res.json(owners);
    } catch (error) {
      res.status(500).json({ error: "Server error fetching pending owners" });
    }
  });

  app.patch("/api/admin/approve-owner/:id", async (req, res) => {
    try {
      await User.findByIdAndUpdate(req.params.id, { is_approved: 1 });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Server error approving owner" });
    }
  });

  // Machines
  app.get("/api/machines", async (req, res) => {
    try {
      const { category, location } = req.query;
      const query: any = {};
      if (category) {
        query.category = category;
      }
      if (location) {
        query.location = { $regex: location as string, $options: 'i' };
      }
      const machines = await Machine.find(query);
      res.json(machines);
    } catch (error) {
      res.status(500).json({ error: "Server error fetching machines" });
    }
  });

  app.post("/api/machines", async (req, res) => {
    try {
      const { owner_id, name, category, location, price_per_hour, image_url, description } = req.body;
      const machine = await Machine.create({
        owner_id, name, category, location, price_per_hour, image_url, description
      });
      res.json({ id: machine.id });
    } catch (error) {
      res.status(500).json({ error: "Server error creating machine" });
    }
  });

  app.get("/api/machines/owner/:ownerId", async (req, res) => {
    try {
      const machines = await Machine.find({ owner_id: req.params.ownerId });
      res.json(machines);
    } catch (error) {
      res.status(500).json({ error: "Server error fetching owner machines" });
    }
  });

  // Bookings
  app.post("/api/bookings", async (req, res) => {
    try {
      const { machine_id, renter_id, start_date, end_date, total_cost } = req.body;
      const booking = await Booking.create({
        machine_id, renter_id, start_date, end_date, total_cost
      });
      res.json({ id: booking.id });
    } catch (error) {
      res.status(500).json({ error: "Server error creating booking" });
    }
  });

  app.get("/api/bookings/owner/:ownerId", async (req, res) => {
    try {
      const machines = await Machine.find({ owner_id: req.params.ownerId }, '_id name');
      const machineIds = machines.map(m => m._id);

      const bookings = await Booking.find({ machine_id: { $in: machineIds } })
        .populate('renter_id', 'name')
        .populate('machine_id', 'name');

      const formattedBookings = bookings.map(b => {
        const obj: any = b.toJSON();
        obj.machine_name = (b.machine_id as any)?.name;
        obj.renter_name = (b.renter_id as any)?.name;
        // Flatten the populated fields back to ids for consistency with frontend
        obj.machine_id = (b.machine_id as any)?._id || b.machine_id;
        obj.renter_id = (b.renter_id as any)?._id || b.renter_id;
        return obj;
      });

      res.json(formattedBookings);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Server error fetching owner bookings" });
    }
  });

  app.get("/api/bookings/renter/:renterId", async (req, res) => {
    try {
      const bookings = await Booking.find({ renter_id: req.params.renterId })
        .populate('machine_id', 'name location price_per_hour');

      const formattedBookings = bookings.map(b => {
        const obj: any = b.toJSON();
        const m = (b.machine_id as any);
        if (m) {
          obj.machine_name = m.name;
          obj.location = m.location;
          obj.price_per_hour = m.price_per_hour;
          obj.machine_id = m._id || m;
        }
        return obj;
      });

      res.json(formattedBookings);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Server error fetching renter bookings" });
    }
  });

  app.patch("/api/bookings/:id", async (req, res) => {
    try {
      const { status } = req.body;
      await Booking.findByIdAndUpdate(req.params.id, { status });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Server error updating booking" });
    }
  });

  // Reviews
  app.post("/api/reviews", async (req, res) => {
    try {
      const { booking_id, rating, comment } = req.body;
      await Review.create({ booking_id, rating, comment });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Server error creating review" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
