const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const { createRemoteJWKSet, jwtVerify } = require("jose-cjs");
require("dotenv").config();

const app = express();

// middleware
app.use(cors());
app.use(express.json());




const JWKS = createRemoteJWKSet(new URL(`${process.env.CLIENT_URL}/api/auth/jwks`));


const verifyToken = async (req, res, next) => {
    const authHeader = req?.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    const token = authHeader.split(" ")[1];
    if (!token) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    try {
        const { payload } = await jwtVerify(token, JWKS);
        // console.log(payload);
        next();
    } catch (error) {
        return res.status(403).json({ message: "Forbidden" });
    }
};




// ===================== MONGO CONFIG =====================
const client = new MongoClient(`${process.env.MONGODB_URI}`);

let db;

async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    db = client.db("travelling"); // Set the database
    return db;
  } catch (err) {
    console.dir(err);
  }
}

// Connect to MongoDB when server starts
connectToMongoDB();






// ===================== ROUTES =====================


app.get("/", (req, res) => {
  res.send("Hello world...");
});

// GET all travelling data
app.get("/experience", async (req, res) => {
  try {
    // Ensure database connection
    if (!db) {
      await connectToMongoDB();
    }
    
    const collection = db.collection("experience"); // Collection name
    const data = await collection.find({}).toArray(); // Get all documents
    
    res.status(200).json({
      data: data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching travelling data",
      error: error.message,
    });
  }
});

// GET experiences by email
app.get("/experience/email/:email",verifyToken, async (req, res) => {
  try {
    if (!db) {
      await connectToMongoDB();
    }

    const { email } = req.params;

    const collection = db.collection("experience");

    const data = await collection.find({ email }).toArray();

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});


// GET a single travelling document by ID
app.get("/experience/:id", verifyToken, async (req, res) => {
  try {
    if (!db) {
      await connectToMongoDB();
    }

    const collection = db.collection("experience");

    let query;

    if (ObjectId.isValid(req.params.id)) {
      query = {
        $or: [
          { _id: new ObjectId(req.params.id) },
          { _id: req.params.id },
        ],
      };
    } else {
      query = {
        _id: req.params.id,
      };
    }

    const data = await collection.findOne(query);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Experience not found",
      });
    }

    res.status(200).json({ data });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching travelling data",
      error: error.message,
    });
  }
});






// Create experience
app.post("/experience", verifyToken, async (req, res) => {
  try {
    if (!db) {
      await connectToMongoDB();
    }

    const collection = db.collection("experience");

    const experienceData = {
      country: req.body.country,
      catagory: req.body.catagory,
      image: req.body.image,
      rating: Number(req.body.rating),
      title: req.body.title,
      subTitle: req.body.subTitle,
      experience: req.body.experience,
      price: Number(req.body.price),
      email: req.body.email,
      createdAt: new Date(),
    };

    const result = await collection.insertOne(experienceData);

    res.status(201).json({
      success: true,
      message: "Travelling data added successfully",
      data: result,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error adding travelling data",
      error: error.message,
    });
  }
});


// PUT - Update travelling data
app.put("/experience/:id", verifyToken, async (req, res) => {
  try {
    if (!db) {
      await connectToMongoDB();
    }
    const { id } = req.params;
    const collection = db.collection("experience");
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: req.body }
    );
    
    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Travelling data not found"
      });
    }
    
    res.status(200).json({
      success: true,
      message: "Travelling data updated successfully",
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating travelling data",
      error: error.message,
    });
  }
});

// DELETE - Remove travelling data
app.delete("/experience/:id", verifyToken, async (req, res) => {
  try {
    if (!db) {
      await connectToMongoDB();
    }
    
    const { id } = req.params;
    const collection = db.collection("experience");
    const result = await collection.deleteOne({ _id: new ObjectId(id) });
    
    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Travelling data not found"
      });
    }
    
    res.status(200).json({
      success: true,
      message: "Travelling data deleted successfully",
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting travelling data",
      error: error.message,
    });
  }
});

// ===================== START SERVER =====================
// app.listen(process.env.PORT || 5000, () => {
//   console.log(`🚀 Server is running on port ${process.env.PORT || 5000}`);
// });

// ===================== EXPORT (IMPORTANT FOR VERCEL) =====================
module.exports = app;