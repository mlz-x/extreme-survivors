
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const Animal = require("./models/animal");

// creates the express application
const app = express();

// gets the port number from the environment file
const PORT = process.env.PORT || 3000;

// gets the mongodb connection string
const dbURI = process.env.MONGODB_URI;

// checks whether the DB connection string exists
if (!dbURI) {
    console.error("MONGODB_URI is missing from the .env file");
    process.exit(1);
}

// tells express to use ejs as the view engine
app.set("view engine", "ejs");

// allows express to serve files from the public folder
app.use(express.static("public"));

// allows express to read data submitted through forms
app.use(express.urlencoded({ extended: true }));

// makes Chart.js available to the browser
app.use("/vendor/chart.js",
    express.static("node_modules/chart.js/dist"));


// returns a friendly message when validation fails
function getValidationMessage(error) {

    if (error.name === "ValidationError") {

        const firstError = Object.values(error.errors)[0];

        return firstError.message;

    }

    return "Something went wrong. Please check your information and try again.";

}


// removes special regular expression characters from search text
function escapeRegex(value) {

    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

}


// checks whether an animal ID has the correct MongoDB format
function isValidAnimalId(id) {

    return /^[0-9a-fA-F]{24}$/.test(id);

}


// displays the statistics page
app.get("/stats", async (req, res) => {

    try {

        // counts all animals in the DB
        const totalAnimals = await Animal.countDocuments();

        // displays the statistics page
        res.render("stats", {
            title: "Statistics",
            totalAnimals: totalAnimals
        });

    } catch (error) {

        console.log("Error loading statistics page:", error);

        res.status(500).send("Error loading statistics");

    }

});


// allowed time periods for the statistics chart
const PERIODS = ["day", "week", "month"];


// retrieves the number of animals added during each period
app.get("/api/animals/stats", async (req, res) => {

    try {

        // sets the default period
        let period = "month";

        // checks whether the selected period is valid
        if (PERIODS.includes(req.query.period)) {
            period = req.query.period;
        }

        // groups animals by the selected time period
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

        // sends the results to the browser
        res.json({
            period: period,
            counts: counts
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

        // gets the search term from the URL
        const search = typeof req.query.search === "string"
            ? req.query.search.trim()
            : "";

        // gets the selected animal type
        const selectedType = typeof req.query.type === "string"
            ? req.query.type
            : "";

        // gets the selected sorting option
        const selectedSort = typeof req.query.sort === "string"
            ? req.query.sort
            : "name";

        // stores the search and filter conditions
        const conditions = [];

        // searches common names and scientific names
        if (search) {

            const searchRegex = new RegExp(escapeRegex(search), "i");

            conditions.push({

                $or: [
                    { name: searchRegex },
                    { scientificName: searchRegex }
                ]

            });

        }

        // stores the available animal type filters
        const typePatterns = {

            mammals: /mammal/i,
            fish: /fish/i,
            amphibians: /amphibian/i,
            invertebrates: /invertebrate/i

        };

        // adds the selected animal type to the search conditions
        if (typePatterns[selectedType]) {

            conditions.push({
                animalType: typePatterns[selectedType]
            });

        } else if (selectedType === "other") {

            // finds animal types outside the main categories
            conditions.push({

                animalType: {
                    $not: /(mammal|fish|amphibian|invertebrate)/i
                }

            });

        }

        // combines the search and filter conditions
        const animalQuery = conditions.length > 0
            ? { $and: conditions }
            : {};

        // stores the available sorting options
        const sortOptions = {

            name: { name: 1 },
            newest: { createdAt: -1 },
            oldest: { createdAt: 1 }

        };

        // uses the selected sorting option
        const sortOrder = sortOptions[selectedSort] || sortOptions.name;

        // retrieves the matching animals from MongoDB
        const animals = await Animal.find(animalQuery).sort(sortOrder);

        // counts all animals, regardless of the current filters
        const totalAnimals = await Animal.countDocuments();

        // stores the available success messages
        const successMessages = {

            created: "Animal successfully added!",
            updated: "Animal successfully updated!",
            deleted: "Animal successfully deleted!"

        };

        // gets the appropriate success message
        const successMessage = successMessages[req.query.success] || null;

        // loads the homepage and passes the animal records
        res.render("index", {

            title: "Home",
            animals: animals,
            totalAnimals: totalAnimals,
            search: search,
            selectedType: selectedType,
            selectedSort: selectedSort,
            successMessage: successMessage

        });

    } catch (error) {

        console.log("Error retrieving animals:", error);

        res.status(500).send("Error loading animals");

    }

});


// displays the create animal form
app.get("/create", (req, res) => {

    res.render("create", {

        title: "Add Animal",
        animal: {},
        errorMessage: null

    });

});


// saves a new animal to MongoDB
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

        // saves the animal to MongoDB
        await animal.save();

        // returns to the homepage with a success message
        res.redirect("/?success=created");

    } catch (error) {

        console.log("Error creating animal:", error);

        // displays the form again with the validation error
        res.status(400).render("create", {

            title: "Add Animal",
            animal: req.body,
            errorMessage: getValidationMessage(error)

        });

    }

});


// displays the edit form for an animal
app.get("/animals/:id/edit", async (req, res) => {

    // checks whether the ID is valid before querying MongoDB
    if (!isValidAnimalId(req.params.id)) {

        return res.status(404).render("404", {
            title: "Page Not Found"
        });

    }

    try {

        // finds the animal using its ID
        const animal = await Animal.findById(req.params.id);

        // checks whether the animal exists
        if (!animal) {

            return res.status(404).render("404", {
                title: "Page Not Found"
            });

        }

        // displays the edit page and passes the animal details
        res.render("edit", {

            title: "Edit Animal",
            animal: animal,
            errorMessage: null

        });

    } catch (error) {

        console.log("Error loading edit page:", error);

        res.status(404).render("404", {
            title: "Page Not Found"
        });

    }

});


// updates an animal after the edit form is submitted
app.post("/animals/:id/edit", async (req, res) => {

    // checks whether the ID is valid before querying MongoDB
    if (!isValidAnimalId(req.params.id)) {

        return res.status(404).render("404", {
            title: "Page Not Found"
        });

    }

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

            return res.status(404).render("404", {
                title: "Page Not Found"
            });

        }

        // returns to the homepage with a success message
        res.redirect("/?success=updated");

    } catch (error) {

        console.log("Error updating animal:", error);

        // retrieves the existing animal
        const existingAnimal = await Animal.findById(req.params.id);

        if (!existingAnimal) {

            return res.status(404).render("404", {
                title: "Page Not Found"
            });

        }

        // keeps the submitted information in the form
        const formAnimal = {
            ...req.body,
            _id: req.params.id
        };

        // displays the edit form again with the validation error
        res.status(400).render("edit", {

            title: "Edit Animal",
            animal: formAnimal,
            errorMessage: getValidationMessage(error)

        });

    }

});


// deletes an animal from MongoDB
app.post("/animals/:id/delete", async (req, res) => {

    // checks whether the ID is valid before querying MongoDB
    if (!isValidAnimalId(req.params.id)) {

        return res.status(404).render("404", {
            title: "Page Not Found"
        });

    }

    try {

        // finds the animal using its ID and deletes it
        const animal = await Animal.findByIdAndDelete(req.params.id);

        // checks whether the animal exists
        if (!animal) {

            return res.status(404).render("404", {
                title: "Page Not Found"
            });

        }

        // returns to the homepage with a success message
        res.redirect("/?success=deleted");

    } catch (error) {

        console.log("Error deleting animal:", error);

        res.status(500).send("Error deleting animal");

    }

});


// retrieves animal statistics grouped by type and habitat
app.get("/api/animals/category-stats", async (req, res) => {

    try {

        // counts animals by their animal type in MongoDB
        const typeResults = await Animal.aggregate([

            {
                $group: {
                    _id: "$animalType",
                    count: { $sum: 1 }
                }
            },

            {
                $sort: {
                    count: -1
                }
            }

        ]);

        // counts animals by their habitat in MongoDB
        const habitatResults = await Animal.aggregate([

            {
                $group: {
                    _id: "$habitat",
                    count: { $sum: 1 }
                }
            },

            {
                $sort: {
                    count: -1
                }
            }

        ]);

        // stores the animal type categories for the charts
        const typeCounts = [];

        // stores the habitat categories for the charts
        const habitatCounts = [];

        // combines the animal types into the main categories
        for (let i = 0; i < typeResults.length; i++) {

            const animalType = typeResults[i]._id.toLowerCase();

            let type = "Other";

            if (animalType.includes("invertebrate")) {
                type = "Invertebrates";
            } else if (animalType.includes("mammal")) {
                type = "Mammals";
            } else if (animalType.includes("fish")) {
                type = "Fish";
            } else if (animalType.includes("amphibian")) {
                type = "Amphibians";
            }

            // checks whether this category is already in the results
            let typeFound = false;

            for (let j = 0; j < typeCounts.length; j++) {

                if (typeCounts[j]._id === type) {
                    typeCounts[j].count += typeResults[i].count;
                    typeFound = true;
                }

            }

            // adds a new category if it has not been found
            if (typeFound === false) {

                typeCounts.push({
                    _id: type,
                    count: typeResults[i].count
                });

            }

        }

        // combines habitats into the main categories
        for (let i = 0; i < habitatResults.length; i++) {

            const habitat = habitatResults[i]._id.toLowerCase();

            let habitatType = "Other";

            if (habitat.includes("desert")) {
                habitatType = "Desert";
            } else if (
                habitat.includes("ocean") ||
                habitat.includes("sea") ||
                habitat.includes("marine")
            ) {
                habitatType = "Ocean";
            } else if (
                habitat.includes("polar") ||
                habitat.includes("antarctic") ||
                habitat.includes("arctic") ||
                habitat.includes("ice")
            ) {
                habitatType = "Polar";
            }

            // checks whether this habitat category is already in the results
            let habitatFound = false;

            for (let j = 0; j < habitatCounts.length; j++) {

                if (habitatCounts[j]._id === habitatType) {
                    habitatCounts[j].count += habitatResults[i].count;
                    habitatFound = true;
                }

            }

            // adds a new habitat if it has not been found
            if (habitatFound === false) {

                habitatCounts.push({
                    _id: habitatType,
                    count: habitatResults[i].count
                });

            }

        }

        // sorts the categories by their count
        typeCounts.sort(function (a, b) {
            return b.count - a.count;
        });

        habitatCounts.sort(function (a, b) {
            return b.count - a.count;
        });

        // sends the results to the browser
        res.json({
            typeCounts: typeCounts,
            habitatCounts: habitatCounts
        });

    } catch (error) {

        console.log("Error retrieving category statistics:", error);

        res.status(500).json({
            error: "Could not retrieve category statistics"
        });

    }

});


// displays the custom 404 page for any unrecognised URL
app.use((req, res) => {

    res.status(404).render("404", {
        title: "Page Not Found"
    });

});


// connects to the MongoDB database
mongoose.connect(dbURI)

    .then(() => {

        console.log("MongoDB connected successfully!");

        // starts the express server
        app.listen(PORT, "localhost", () => {

            console.log(`Server started on http://localhost:${PORT}`);

        });

    })

    .catch((error) => {

        console.log("MongoDB connection error:", error);

    });