
// loads environment variables from the .env file
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const Animal = require("./models/animal");

const app = express();

const PORT = process.env.PORT || 3000;
const dbURI = process.env.MONGODB_URI;

// checks that a database connection string has been provided
if (!dbURI) {
    console.error("MONGODB_URI is missing from the .env file");
    process.exit(1);
}
// sets EJS as the view engine
app.set("view engine", "ejs");

// makes files in the public folder available to the browser
app.use(express.static("public"));

// allows Express to read information submitted through HTML forms
app.use(express.urlencoded({ extended: true }));

// makes the Chart.js files available to the browser
app.use("/vendor/chart.js",
    express.static("node_modules/chart.js/dist"));

// gets a useful message from a validation error
function getValidationMessage(error) {
    if (error.name === "ValidationError") {
        const firstError = Object.values(error.errors)[0];
        return firstError.message;
    }

    return "Something went wrong. Please check your information and try again.";
}

// escapes special characters so they are treated as normal search text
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
        const totalAnimals = await Animal.countDocuments();

        res.render("stats", {
            title: "Statistics",
            totalAnimals: totalAnimals
        });

    } catch (error) {
        console.log("Error loading statistics page:", error);
        res.status(500).send("Error loading statistics");
    }
});

const PERIODS = ["day", "week", "month"];

// returns animal stats as JSON
app.get("/api/animals/stats", async (req, res) => {
    try {
        let period = "month";

        if (PERIODS.includes(req.query.period)) {
            period = req.query.period;
        }

        // groups animal records by the selected time period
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

// homepage
app.get("/", async (req, res) => {
    try {
        const search = typeof req.query.search === "string"
            ? req.query.search.trim()
            : "";

        const selectedType = typeof req.query.type === "string"
            ? req.query.type
            : "";

        const selectedSort = typeof req.query.sort === "string"
            ? req.query.sort
            : "name";

        // stores the search and filter conditions
        const conditions = [];

        if (search) {
            // creates a case-insensitive search pattern
            const searchRegex = new RegExp(escapeRegex(search), "i");

            // searches both common and scientific names
            conditions.push({
                $or: [
                    { name: searchRegex },
                    { scientificName: searchRegex }
                ]
            });
        }

        const typePatterns = {
            mammals: /mammal/i,
            fish: /fish/i,
            amphibians: /amphibian/i,
            invertebrates: /invertebrate/i
        };

        if (typePatterns[selectedType]) {
            conditions.push({
                animalType: typePatterns[selectedType]
            });

        } else if (selectedType === "other") {
            conditions.push({
                animalType: {
                    $not: /(mammal|fish|amphibian|invertebrate)/i
                }
            });
        }

        // combines the selected search and filter conditions
        const animalQuery = conditions.length > 0
            ? { $and: conditions }
            : {};

        const sortOptions = {
            name: { name: 1 },
            newest: { createdAt: -1 },
            oldest: { createdAt: 1 }
        };

        const sortOrder = sortOptions[selectedSort] || sortOptions.name;

        // retrieves matching animals and sorts the results
        const animals = await Animal.find(animalQuery).sort(sortOrder);

        const totalAnimals = await Animal.countDocuments();

        const successMessages = {
            created: "Animal successfully added!",
            updated: "Animal successfully updated!",
            deleted: "Animal successfully deleted!"
        };

        const successMessage = successMessages[req.query.success] || null;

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

// displays the form used to add a new animal
app.get("/create", (req, res) => {
    res.render("create", {
        title: "Add Animal",
        animal: {},
        errorMessage: null
    });
});

// handles the submitted create animal form
app.post("/create", async (req, res) => {
    try {
        const animal = new Animal({
            name: req.body.name,
            scientificName: req.body.scientificName,
            animalType: req.body.animalType,
            habitat: req.body.habitat,
            survivalMethod: req.body.survivalMethod,
            description: req.body.description,
            image: req.body.image
        });

        await animal.save();

        res.redirect("/?success=created");

    } catch (error) {
        console.log("Error creating animal:", error);

        res.status(400).render("create", {
            title: "Add Animal",
            animal: req.body,
            errorMessage: getValidationMessage(error)
        });
    }
});

// displays the edit form for an existing animal
app.get("/animals/:id/edit", async (req, res) => {
    if (!isValidAnimalId(req.params.id)) {
        return res.status(404).render("404", {
            title: "Page Not Found"
        });
    }

    try {
        const animal = await Animal.findById(req.params.id);

        if (!animal) {
            return res.status(404).render("404", {
                title: "Page Not Found"
            });
        }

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

// handles the submitted edit animal form
app.post("/animals/:id/edit", async (req, res) => {
    if (!isValidAnimalId(req.params.id)) {
        return res.status(404).render("404", {
            title: "Page Not Found"
        });
    }

    try {
        // finds the animal by ID and updates its information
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
                // runs the schema validation rules on the updated values
                runValidators: true,
                new: true
            }
        );

        if (!animal) {
            return res.status(404).render("404", {
                title: "Page Not Found"
            });
        }

        res.redirect("/?success=updated");

    } catch (error) {
        console.log("Error updating animal:", error);

        const existingAnimal = await Animal.findById(req.params.id);

        if (!existingAnimal) {
            return res.status(404).render("404", {
                title: "Page Not Found"
            });
        }

        // keeps the submitted values if validation fails
        const formAnimal = {
            ...req.body,
            _id: req.params.id
        };

        res.status(400).render("edit", {
            title: "Edit Animal",
            animal: formAnimal,
            errorMessage: getValidationMessage(error)
        });
    }
});

// deletes an animal from MongoDB
app.post("/animals/:id/delete", async (req, res) => {
    if (!isValidAnimalId(req.params.id)) {
        return res.status(404).render("404", {
            title: "Page Not Found"
        });
    }

    try {
        const animal = await Animal.findByIdAndDelete(req.params.id);

        if (!animal) {
            return res.status(404).render("404", {
                title: "Page Not Found"
            });
        }

        res.redirect("/?success=deleted");

    } catch (error) {
        console.log("Error deleting animal:", error);
        res.status(500).send("Error deleting animal");
    }
});

// gets animal statistics grouped by type and habitat
app.get("/api/animals/category-stats", async (req, res) => {
    try {
        // groups animals by their type and counts each group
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

        // groups animals by their habitat and counts each group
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

        const typeCounts = [];
        const habitatCounts = [];

        // checks each animal type and places it into a main category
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

            // starts by assuming this category has not been added yet
            let typeFound = false;

            // checks whether this category is already in the results array
            for (let j = 0; j < typeCounts.length; j++) {
                if (typeCounts[j]._id === type) {
                    // adds the count to the category if it already exists
                    typeCounts[j].count += typeResults[i].count;
                    typeFound = true;
                }
            }

            // adds a new category if it has not been found in the array
            if (typeFound === false) {
                typeCounts.push({
                    _id: type,
                    count: typeResults[i].count
                });
            }
        }

        // checks each habitat and places it into a main category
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

            // starts by assuming this habitat has not been added yet
            let habitatFound = false;

            // checks whether this habitat is already in the results array
            for (let j = 0; j < habitatCounts.length; j++) {
                if (habitatCounts[j]._id === habitatType) {
                    // adds the count to the habitat if it already exists
                    habitatCounts[j].count += habitatResults[i].count;
                    habitatFound = true;
                }
            }

            // adds a new habitat if it has not been found in the array
            if (habitatFound === false) {
                habitatCounts.push({
                    _id: habitatType,
                    count: habitatResults[i].count
                });
            }
        }

        // sorts categories by their animal counts, highest first
        typeCounts.sort(function (a, b) {
            return b.count - a.count;
        });

        habitatCounts.sort(function (a, b) {
            return b.count - a.count;
        });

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

// displays the 404 page for invalid urls
app.use((req, res) => {
    res.status(404).render("404", {
        title: "Page Not Found"
    });
});

// connects to MongoDB before starting the server
mongoose.connect(dbURI)
    .then(() => {
        console.log("MongoDB connected successfully!");

        // makes the server accessible for external connections
        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server started on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.log("MongoDB connection error:", error);
    });
