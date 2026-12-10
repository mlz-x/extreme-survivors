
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

// allows express to read data submitted through forms
app.use(express.urlencoded({ extended: true }));

// makes Chart.js available to the browser
app.use("/vendor/chart.js",
    express.static("node_modules/chart.js/dist"));


// displays the statistics page
app.get("/stats", (req, res) => {

    res.render("stats", {
        title: "Statistics"
    });

});


// allowed time periods for the statistics chart
const PERIODS = ["day", "week", "month"];


// retrieves the number of animals added during each period
app.get("/api/animals/stats", async (req, res) => {

    try {

        let period = "month";

        if (PERIODS.includes(req.query.period)) {
            period = req.query.period;
        }

        const counts = await Animal.aggregate([

            {
                $match: {
                    createdAt: { $type: "date" }
                }
            },

            {
                $group: {
                    _id: {
                        $dateTrunc: {
                            date: "$createdAt",
                            unit: period,
                            startOfWeek: "monday"
                        }
                    },
                    count: { $sum: 1 }
                }
            },

            {
                $sort: {
                    _id: 1
                }
            },

            {
                $project: {
                    _id: 0,
                    count: 1,
                    start: {
                        $dateToString: {
                            date: "$_id",
                            format: "%Y-%m-%d"
                        }
                    }
                }
            }

        ]);

        res.json({
            period,
            counts
        });

    } catch (error) {

        console.log("Error retrieving animal statistics:", error);

        res.status(500).json({
            error: "Could not retrieve animal statistics"
        });

    }

});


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

        res.status(500).send("Error loading animals");

    }

});


// displays the create animal form
app.get("/create", (req, res) => {

    res.render("create", {
        title: "Add Animal"
    });

});


// saves a new animal to mongodb
app.post("/create", async (req, res) => {

    try {

        // creates a new animal using the submitted form information
        const animal = new Animal({

            name: req.body.name,
            scientificName: req.body.scientificName,
            animalType: req.body.animalType,
            habitat: req.body.habitat,
            survivalMethod: req.body.survivalMethod,
            description: req.body.description,
            image: req.body.image

        });

        // saves the animal to mongodb
        await animal.save();

        // returns to the homepage
        res.redirect("/");

    } catch (error) {

        console.log("Error creating animal:", error);

        res.status(500).send("Error creating animal");

    }

});


// displays the edit form for an animal
app.get("/animals/:id/edit", async (req, res) => {

    try {

        // finds the animal using its ID
        const animal = await Animal.findById(req.params.id);

        // checks whether the animal exists
        if (!animal) {

            return res.status(404).send("Animal not found");

        }

        // displays the edit page and passes the animal details
        res.render("edit", {
            title: "Edit Animal",
            animal: animal
        });

    } catch (error) {

        console.log("Error loading edit page:", error);

        res.status(500).send("Error loading edit page");

    }

});


// updates an animal after the edit form is submitted
app.post("/animals/:id/edit", async (req, res) => {

    try {

        // finds the animal and updates its information
        const animal = await Animal.findByIdAndUpdate(

            req.params.id,

            {
                name: req.body.name,
                scientificName: req.body.scientificName,
                animalType: req.body.animalType,
                habitat: req.body.habitat,
                survivalMethod: req.body.survivalMethod,
                description: req.body.description,
                image: req.body.image
            },

            {
                runValidators: true,
                new: true
            }

        );

        // checks whether the animal exists
        if (!animal) {

            return res.status(404).send("Animal not found");

        }

        // returns to the homepage after updating
        res.redirect("/");

    } catch (error) {

        console.log("Error updating animal:", error);

        res.status(500).send("Error updating animal");

    }

});


// deletes an animal from mongodb
app.post("/animals/:id/delete", async (req, res) => {

    try {

        // finds the animal using its ID and deletes it
        const animal = await Animal.findByIdAndDelete(req.params.id);

        // checks whether the animal exists
        if (!animal) {

            return res.status(404).send("Animal not found");

        }

        // returns to the homepage after deleting
        res.redirect("/");

    } catch (error) {

        console.log("Error deleting animal:", error);

        res.status(500).send("Error deleting animal");

    }

});


// retrieves animal statistics grouped by type and habitat
app.get("/api/animals/category-stats", async (req, res) => {

    try {

        const results = await Animal.aggregate([

            {
                $facet: {

                    // groups animals by type
                    typeCounts: [

                        {
                            $group: {
                                _id: {
                                    $switch: {

                                        branches: [

                                            {
                                                case: {
                                                    $regexMatch: {
                                                        input: { $toLower: "$animalType" },
                                                        regex: "invertebrate"
                                                    }
                                                },
                                                then: "Invertebrates"
                                            },

                                            {
                                                case: {
                                                    $regexMatch: {
                                                        input: { $toLower: "$animalType" },
                                                        regex: "mammal"
                                                    }
                                                },
                                                then: "Mammals"
                                            },

                                            {
                                                case: {
                                                    $regexMatch: {
                                                        input: { $toLower: "$animalType" },
                                                        regex: "fish"
                                                    }
                                                },
                                                then: "Fish"
                                            },

                                            {
                                                case: {
                                                    $regexMatch: {
                                                        input: { $toLower: "$animalType" },
                                                        regex: "amphibian"
                                                    }
                                                },
                                                then: "Amphibians"
                                            }

                                        ],

                                        default: "Other"

                                    }
                                },

                                count: { $sum: 1 }

                            }
                        },

                        {
                            $sort: {
                                count: -1
                            }
                        }

                    ],


                    // groups animals by habitat
                    habitatCounts: [

                        {
                            $group: {
                                _id: {
                                    $switch: {

                                        branches: [

                                            {
                                                case: {
                                                    $regexMatch: {
                                                        input: { $toLower: "$habitat" },
                                                        regex: "desert"
                                                    }
                                                },
                                                then: "Desert"
                                            },

                                            {
                                                case: {
                                                    $regexMatch: {
                                                        input: { $toLower: "$habitat" },
                                                        regex: "ocean|sea|marine"
                                                    }
                                                },
                                                then: "Ocean"
                                            },

                                            {
                                                case: {
                                                    $regexMatch: {
                                                        input: { $toLower: "$habitat" },
                                                        regex: "polar|antarctic|arctic|ice"
                                                    }
                                                },
                                                then: "Polar"
                                            }

                                        ],

                                        default: "Other"

                                    }
                                },

                                count: { $sum: 1 }

                            }
                        },

                        {
                            $sort: {
                                count: -1
                            }
                        }

                    ]

                }
            }

        ]);

        res.json({

            typeCounts: results[0].typeCounts,
            habitatCounts: results[0].habitatCounts

        });

    } catch (error) {

        console.log("Error retrieving category statistics:", error);

        res.status(500).json({
            error: "Could not retrieve category statistics"
        });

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
