
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const Animal = require("./models/animal");

// creates the express application
const app = express();

// gets the port number from the environment file
const PORT = process.env.PORT || 3000;

// tells express to use ejs as the view engine
app.set("view engine", "ejs");

// allows express to serve files from the public folder
app.use(express.static("public"));

// handles requests to the homepage
app.get("/", async (req, res) => {

    try {

        // retrieves all animal records from mongodb
        const animals = await Animal.find();

        // loads the homepage and passes the page title and animal records to ejs
        res.render("index", {
            title: "Home",
            animals: animals
        });

    } catch (error) {

        // displays an error if the animals cannot be retrieved
        console.log("Error retrieving animals:", error);

        // sends an error response to the browser
        res.status(500).send("Error loading animals");

    }

});

// connects to the mongodb database
mongoose.connect(process.env.MONGODB_URI)

    .then(() => {

        // confirms that mongodb connected successfully
        console.log("MongoDB connected successfully!");

        // starts the express server and listens for incoming requests
        app.listen(PORT, "localhost", () => {

            // displays the server address in the terminal
            console.log(`Server started on http://localhost:${PORT}`);

        });

    })

    .catch((error) => {

        // displays an error if the mongodb connection fails
        console.log("MongoDB connection error:", error);

    });
