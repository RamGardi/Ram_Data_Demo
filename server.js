
const express = require("express");
const cors = require("cors");
const initSqlJs = require("sql.js");
const fs = require("fs");

const app = express();

app.use(cors());
app.use(express.json());


// 1. Start Database
async function startServer() {

    const SQL = await initSqlJs();

    let db;

    if (fs.existsSync("games.db")) {
        const file = fs.readFileSync("games.db");
        db = new SQL.Database(file);
    } else {
        db = new SQL.Database();
    }


    // 2. Create Games Table
    db.run(`
        CREATE TABLE IF NOT EXISTS games (
            id INTEGER PRIMARY KEY,
            name TEXT
        )
    `);


    // 3. Save Database to Computer
    function saveDatabase() {
        const data = db.export();
        fs.writeFileSync("games.db", Buffer.from(data));
    }

    saveDatabase();


    // 4. Receive Game from Frontend and Save
    app.post("/save-game", function (req, res) {

        const name = req.body.name;

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).send("Game name is required");
        }

        db.run(
            "INSERT INTO games (name) VALUES (?)",
            [name.trim()]
        );

        saveDatabase();

        console.log("Saved Game:", name);

        res.send("Game Saved!");
    });


    // 5. Send Saved Games to Frontend
    app.get("/save-game", function (req, res) {

        const result = db.exec("SELECT * FROM games");

        let games = [];

        if (result.length > 0) {
            games = result[0].values.map(function (row) {
                return {
                    id: row[0],
                    name: row[1]
                };
            });
        }

        res.json(games);
    });


    // 6. Receive Updated Game and Save Changes
    app.post("/update-game", function (req, res) {

        const gameId = req.body.id;
        const newName = req.body.name;

        if (!Number.isInteger(gameId) ||
            typeof newName !== "string" ||
            !newName.trim()) {

            return res.status(400).send("Invalid game details");
        }

        db.run(
            "UPDATE games SET name = ? WHERE id = ?",
            [newName.trim(), gameId]
        );

        saveDatabase();

        console.log("Updated Game:", newName);

        res.send("Game Updated!");
    });


    // 7. Receive Game ID and Delete from Database
    app.post("/delete-game", function (req, res) {

        const gameId = req.body.id;

        if (!Number.isInteger(gameId)) {
            return res.status(400).send("Invalid game ID");
        }

        db.run(
            "DELETE FROM games WHERE id = ?",
            [gameId]
        );

        saveDatabase();

        console.log("Deleted Game ID:", gameId);

        res.send("Game Deleted!");
    });


    // 8. Start Backend Server
    app.listen(3000, function () {
        console.log("Backend running at http://localhost:3000");
    });
}

startServer().catch(console.error);
