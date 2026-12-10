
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

// makes Chart.js available to the browser
app.use("/vendor/chart.js",
    express.static("node_modules/chart.js/dist"));

// displays the statistics page
app.get("/stats", (req, res) => {
    res.render("stats", { title: "Statistics" });
});

// allowed time periods for the statistics chart
const PERIODS = ["day", "week", "month"];

// retrieves the number of animals added during each period
app.get("/api/animals/stats", async (req, res) => {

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
            $sort: { _id: 1 }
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

    res.json({ period, counts });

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

        // sends an error response to the browser
        res.status(500).send("Error loading animals");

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

                        { $sort: { count: -1 } }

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

                        { $sort: { count: -1 } }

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
