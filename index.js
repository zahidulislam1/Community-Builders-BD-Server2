const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");
const serviceAccount = require("./serviceKey.json");
require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const app = express();
const port = 3000;

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const uri = `mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@cluster0.jmftqsk.mongodb.net/?appName=Cluster0`;

app.use(cors());
app.use(express.json());

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});
const verifyToken = async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization) {
    res.status(401).send({
      message: "unauthorized access. token not found",
    });
  }
  const token = authorization.split(" ")[1];

  try {
    await admin.auth().verifyIdToken(token);
    next();
  } catch (error) {
    res.status(401).send({
      message: "unauthorized access",
    });
  }
};
async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();
    const db = client.db("Community-Builders-bd-db");
    const createEventCollection = db.collection("Create-Event");
    const joinedEventCollection = db.collection("Joined-Event");

    app.get("/create-event", async (req, res) => {
      const result = await createEventCollection.find().toArray();
      res.send(result);
    });
    app.get("/create-event/:id", verifyToken, async (req, res) => {
      const { id } = req.params;

      const result = await createEventCollection.findOne({
        _id: new ObjectId(id),
      });

      res.send(result);
    });
    app.get("/manage-event", async (req, res) => {
      const email = req.query.email;
      const result = await createEventCollection
        .find({ created_by: email })
        .toArray();
      res.send(result);
    });
    app.get("/my-joined-event", async (req, res) => {
      const email = req.query.email;
      const result = await joinedEventCollection
        .find({ joined_by: email })
        .sort({ eventDate: "desc" })
        .toArray();
      res.send(result);
    });

    app.post("/create-event", async (req, res) => {
      const data = req.body;
      const result = await createEventCollection.insertOne(data);
      res.send(result);
    });
    app.post("/joined-event", async (req, res) => {
      const data = req.body;

      const result = await joinedEventCollection.insertOne(data);
      res.send(result);
    });

    app.put("/create-event/:id", async (req, res) => {
      const { id } = req.params;
      const data = req.body;

      const objectId = new ObjectId(id);
      const filter = { _id: objectId };
      const update = {
        $set: data,
      };

      const result = await createEventCollection.updateOne(filter, update);

      res.send(result);
    });
    app.delete("/create-event/:id", async (req, res) => {
      const { id } = req.params;
      const objectId = new ObjectId(id);
      const filter = { _id: objectId };
      const result = await createEventCollection.deleteOne(filter);
      res.send(result);
    });

    // await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
  }
}
run().catch(console.dir);
app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
