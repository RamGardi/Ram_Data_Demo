
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");
const WebSocket = require("ws");

const app = express();

app.use(cors());
app.use(express.json());


// 1. Connect Backend to Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    {
        realtime: {
            transport: WebSocket
        }
    }
);


// 2. Show Website
app.use(express.static(path.join(__dirname, "public")));


// 3. Receive Game from Frontend and Save
app.post("/save-game", async function (req, res) {

    const name = req.body.name;

    if (typeof name !== "string" || !name.trim()) {
        return res.status(400).send("Enter game name");
    }

    const { error } = await supabase
        .from("games")
        .insert({ name: name.trim() });

    if (error) {
        console.error(error);
        return res.status(500).send("Cannot save game");
    }

    console.log("Saved Game:", name);

    res.send("Game Saved!");
});


// 4. Send Saved Games to Frontend
app.get("/save-game", async function (req, res) {

    const { data, error } = await supabase
        .from("games")
        .select("id, name")
        .order("id");

    if (error) {
        console.error(error);
        return res.status(500).send("Cannot load games");
    }

    res.json(data);
});


// 5. Receive Updated Game from Frontend
app.post("/update-game", async function (req, res) {

    const gameId = req.body.id;
    const newName = req.body.name;

    if (!Number.isInteger(gameId) ||
        typeof newName !== "string" ||
        !newName.trim()) {
        return res.status(400).send("Invalid game details");
    }

    const { error } = await supabase
        .from("games")
        .update({ name: newName.trim() })
        .eq("id", gameId);

    if (error) {
        console.error(error);
        return res.status(500).send("Cannot update game");
    }

    console.log("Updated Game:", newName);

    res.send("Game Updated!");
});


// 6. Receive Game ID from Frontend and Delete
app.post("/delete-game", async function (req, res) {

    const gameId = req.body.id;

    if (!Number.isInteger(gameId)) {
        return res.status(400).send("Invalid game ID");
    }

    const { error } = await supabase
        .from("games")
        .delete()
        .eq("id", gameId);

    if (error) {
        console.error(error);
        return res.status(500).send("Cannot delete game");
    }

    console.log("Deleted Game ID:", gameId);

    res.send("Game Deleted!");
});


// 7. Start Backend Server Locally
if (require.main === module) {
    app.listen(3000, function () {
        console.log("Backend running at http://localhost:3000");
    });
}

module.exports = app;
