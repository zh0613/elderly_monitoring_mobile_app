const express = require('express');
const cors = require('cors');
require('dotenv').config();
const connectDB = require("./config/db");

const app = express();
const PORT = 5000;  

app.use(cors());
app.use(express.json());

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/reminders", require("./routes/reminderRoutes"));
app.use("/api/records", require("./routes/recordRoutes"));
app.use("/api/falls", require("./routes/fallRoutes"));
app.use("/api/reminders", require("./routes/reminderRoutes"));

connectDB().then(() => {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});


