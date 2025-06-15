// File: packages/server/src/server.js

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cron = require('node-cron');
const { startCleanupJob } = require('./services/cleanup.service'); 
const compressRoutes = require('./api/compress.routes');

const app = express();
const PORT = process.env.PORT;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Hello from PocketFile Backend!");
});

app.use('/api/compress', compressRoutes);

app.listen(PORT, () => {
  console.log(`Server is running on this ${PORT}`);
  startCleanupJob();
});