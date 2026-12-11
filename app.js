
// loads environment variables from the .env file
// this allows the app to access settings like the DB connection string
require("dotenv").config();

// imports Express to create the web server
const express = require("express");

// imports Mongoose to connect to MongoDB
const mongoose = require("mongoose");

// imports the Animal model so we can work with animal records
const Animal = require("./models/animal");

// creates the Express application
const app = express();

// gets the port from the .env file
// uses port 3000 if no port has been set
const PORT = process.env.PORT || 3000;

// gets the MongoDB connection string from the environment variables
const dbURI = process.env.MONGODB_URI;

// checks that a DB connection string has been provided
if (!dbURI) {

    // displays an error if the connection string is missing
    console.error("MONGODB_URI is missing from the .env file");

    // stops the app because it cannot connect to MongoDB
    process.exit(1);
}


// sets EJS as the view engine
// this allows Express to render the EJS pages in the views folder
app.set("view engine", "ejs");

// makes files in the public folder available to the browser
// this includes CSS, JavaScript and images
app.use(express.static("public"));

// allows Express to read information submitted through HTML forms
app.use(express.urlencoded({ extended: true }));

// makes the Chart.js files available to the browser
// the files are loaded from the node_modules folder
app.use("/vendor/chart.js",
    express.static("node_modules/chart.js/dist"));


// function to get a useful message from a validation error
function getValidationMessage(error) {

    // checks if the error was caused by Mongoose validation
    if (error.name === "ValidationError") {

        // gets the first validation error from the object
        const firstError = Object.values(error.errors)[0];

        // returns the message for that validation error
        return firstError.message;
    }

    // returns a general message for other types of errors
    return "Something went wrong. Please check your information and try again.";
}


// function to escape special characters in search text
function escapeRegex(value) {

    // adds a backslash before regex characters
    // this stops search text being treated as a regex command
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}


// checks whether an animal ID has the correct MongoDB format
function isValidAnimalId(id) {

    // MongoDB ObjectIds contain 24 hexadecimal characters
    // returns true if the ID matches this format
    return /^[0-9a-fA-F]{24}$/.test(id);
}


// ROUTE: displays the statistics page
app.get("/stats", async (req, res) => {

    try {

        // counts all animal records stored in the DB
        // countDocuments returns the total number of matching records
        const totalAnimals = await Animal.countDocuments();

        // loads the stats.ejs page
        // passes the page title and total animal count into the view
        res.render("stats", {
            title: "Statistics",
            totalAnimals: totalAnimals
        });

    } catch (error) {

        // logs the error in the terminal for debugging
        console.log("Error loading statistics page:", error);

        // sends a server error if the page cannot be loaded
        res.status(500).send("Error loading statistics");
    }

});


// stores the time periods allowed by the statistics route
// prevents users from requesting unsupported periods
const PERIODS = ["day", "week", "month"];


// ROUTE: returns animal statistics as JSON
// the browser uses this data to create the time-based chart
app.get("/api/animals/stats", async (req, res) => {

    try {

        // sets the default time period to month
        let period = "month";

        // checks if the user selected an allowed time period
        if (PERIODS.includes(req.query.period)) {

            // uses the selected period if it is valid
            period = req.query.period;
        }

        // runs a MongoDB aggregation to count animals by date
        const counts = await Animal.aggregate([

            // STAGE 1: filters the records
            // only includes animals that have a valid createdAt date
            {
                $match: {
                    createdAt: { $type: "date" }
                }
            },

            // STAGE 2: groups records by the selected time period
            {
                $group: {

                    // creates a group for each day, week or month
                    _id: {
                        $dateTrunc: {

                            // uses the createdAt field to group the records
                            date: "$createdAt",

                            // sets the grouping period from the request
                            unit: period,

                            // makes weeks start on Monday
                            startOfWeek: "monday"
                        }
                    },

                    // adds 1 for every animal in each group
                    count: { $sum: 1 }
                }
            },

            // STAGE 3: sorts the groups by date
            // 1 means oldest date first
            {
                $sort: {
                    _id: 1
                }
            },

            // STAGE 4: selects the fields needed by the chart
            {
                $project: {

                    // hides the default MongoDB ID
                    _id: 0,

                    // keeps the animal count
                    count: 1,

                    // converts the grouped date into a readable string
                    start: {
                        $dateToString: {

                            // uses the date created by the group stage
                            date: "$_id",

                            // formats the date as year-month-day
                            format: "%Y-%m-%d"
                        }
                    }
                }
            }

        ]);

        // sends the selected period and results back as JSON
        // the frontend JavaScript uses this information for the chart
        res.json({
            period: period,
            counts: counts
        });

    } catch (error) {

        // logs the error if the aggregation fails
        console.log("Error retrieving animal statistics:", error);

        // sends an error response to the browser
        res.status(500).json({
            error: "Could not retrieve animal statistics"
        });
    }

});


// ROUTE: displays the homepage
app.get("/", async (req, res) => {

    try {

        // gets the search term from the URL query string
        // checks the value is a string before using it
        const search = typeof req.query.search === "string"
            ? req.query.search.trim()
            : "";

        // gets the selected animal type from the URL
        const selectedType = typeof req.query.type === "string"
            ? req.query.type
            : "";

        // gets the selected sorting option
        // uses name as the default sorting option
        const selectedSort = typeof req.query.sort === "string"
            ? req.query.sort
            : "name";

        // creates an empty array to store search conditions
        const conditions = [];

        // checks if the user entered something in the search box
        if (search) {

            // creates a case-insensitive search pattern
            const searchRegex = new RegExp(escapeRegex(search), "i");

            // adds a search for common names and scientific names
            conditions.push({

                $or: [
                    { name: searchRegex },
                    { scientificName: searchRegex }
                ]

            });

        }

        // stores the patterns used to filter animal types
        const typePatterns = {

            // matches animal types containing these words
            mammals: /mammal/i,
            fish: /fish/i,
            amphibians: /amphibian/i,
            invertebrates: /invertebrate/i

        };

        // checks if the selected type matches one of the main categories
        if (typePatterns[selectedType]) {

            // adds the selected type to the search conditions
            conditions.push({
                animalType: typePatterns[selectedType]
            });

        } else if (selectedType === "other") {

            // finds animal types that do not match the main categories
            conditions.push({

                animalType: {
                    $not: /(mammal|fish|amphibian|invertebrate)/i
                }

            });

        }

        // combines all search conditions into one MongoDB query
        // uses an empty object if no search or filter was selected
        const animalQuery = conditions.length > 0
            ? { $and: conditions }
            : {};

        // stores the available sorting options
        const sortOptions = {

            // sorts animal names alphabetically
            name: { name: 1 },

            // shows the newest records first
            newest: { createdAt: -1 },

            // shows the oldest records first
            oldest: { createdAt: 1 }

        };

        // gets the selected sort order
        // defaults to sorting by name if the option is not recognised
        const sortOrder = sortOptions[selectedSort] || sortOptions.name;

        // finds animals that match the search and filter conditions
        // sort() arranges the results using the selected order
        const animals = await Animal.find(animalQuery).sort(sortOrder);

        // counts all animal records in the DB
        // this count is not affected by the search filters
        const totalAnimals = await Animal.countDocuments();

        // stores the messages shown after successful actions
        const successMessages = {

            created: "Animal successfully added!",
            updated: "Animal successfully updated!",
            deleted: "Animal successfully deleted!"

        };

        // gets the success message using the URL query value
        // returns null if there is no matching message
        const successMessage = successMessages[req.query.success] || null;

        // renders the homepage and passes the required data into EJS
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

        // logs any errors when retrieving the animal records
        console.log("Error retrieving animals:", error);

        // sends an error if the homepage cannot load
        res.status(500).send("Error loading animals");
    }

});


// ROUTE: displays the form used to add a new animal
app.get("/create", (req, res) => {

    // renders the create page
    // passes an empty animal object because this is a new record
    res.render("create", {

        title: "Add Animal",
        animal: {},
        errorMessage: null

    });

});


// ROUTE: handles the submitted create animal form
app.post("/create", async (req, res) => {

    try {

        // creates a new Animal object using the form values
        // req.body contains the information submitted by the user
        const animal = new Animal({

            name: req.body.name,
            scientificName: req.body.scientificName,
            animalType: req.body.animalType,
            habitat: req.body.habitat,
            survivalMethod: req.body.survivalMethod,
            description: req.body.description,
            image: req.body.image

        });

        // saves the new animal record to MongoDB
        await animal.save();

        // redirects to the homepage after a successful save
        // the query string is used to display a success message
        res.redirect("/?success=created");

    } catch (error) {

        // logs the error in the terminal
        console.log("Error creating animal:", error);

        // returns to the create form if validation fails
        // sends the submitted values back so the user does not lose them
        res.status(400).render("create", {

            title: "Add Animal",
            animal: req.body,
            errorMessage: getValidationMessage(error)

        });

    }

});


// ROUTE: displays the edit form for an existing animal
app.get("/animals/:id/edit", async (req, res) => {

    // checks the ID format before making a DB query
    if (!isValidAnimalId(req.params.id)) {

        // displays the 404 page if the ID is invalid
        return res.status(404).render("404", {
            title: "Page Not Found"
        });

    }

    try {

        // searches MongoDB for the animal with this ID
        const animal = await Animal.findById(req.params.id);

        // checks whether a matching animal was found
        if (!animal) {

            // displays the 404 page if no record exists
            return res.status(404).render("404", {
                title: "Page Not Found"
            });

        }

        // renders the edit page and passes the animal details
        res.render("edit", {

            title: "Edit Animal",
            animal: animal,
            errorMessage: null

        });

    } catch (error) {

        // logs errors that happen while loading the edit page
        console.log("Error loading edit page:", error);

        // displays the 404 page if the request cannot be completed
        res.status(404).render("404", {
            title: "Page Not Found"
        });

    }

});


// ROUTE: handles the submitted edit animal form
app.post("/animals/:id/edit", async (req, res) => {

    // checks the ID format before making a DB query
    if (!isValidAnimalId(req.params.id)) {

        // displays the 404 page if the ID is invalid
        return res.status(404).render("404", {
            title: "Page Not Found"
        });

    }

    try {

        // finds the animal using its ID and updates its fields
        const animal = await Animal.findByIdAndUpdate(

            // ID of the animal to update
            req.params.id,

            // new values taken from the submitted form
            {
                name: req.body.name,
                scientificName: req.body.scientificName,
                animalType: req.body.animalType,
                habitat: req.body.habitat,
                survivalMethod: req.body.survivalMethod,
                description: req.body.description,
                image: req.body.image
            },

            // options for the update
            {
                // runs the schema validation rules on the new values
                runValidators: true,

                // returns the updated animal instead of the old one
                new: true
            }

        );

        // checks if an animal with this ID was found
        if (!animal) {

            // displays the 404 page if the record does not exist
            return res.status(404).render("404", {
                title: "Page Not Found"
            });

        }

        // returns to the homepage after a successful update
        res.redirect("/?success=updated");

    } catch (error) {

        // logs the error if the update fails
        console.log("Error updating animal:", error);

        // gets the original animal from MongoDB
        const existingAnimal = await Animal.findById(req.params.id);

        // checks if the original animal still exists
        if (!existingAnimal) {

            return res.status(404).render("404", {
                title: "Page Not Found"
            });

        }

        // stores the submitted form values
        // also adds the animal ID so the edit form action still works
        const formAnimal = {
            ...req.body,
            _id: req.params.id
        };

        // displays the edit form again with the validation message
        res.status(400).render("edit", {

            title: "Edit Animal",
            animal: formAnimal,
            errorMessage: getValidationMessage(error)

        });

    }

});


// ROUTE: deletes an animal from MongoDB
app.post("/animals/:id/delete", async (req, res) => {

    // checks the ID format before making a DB query
    if (!isValidAnimalId(req.params.id)) {

        // displays the 404 page if the ID is invalid
        return res.status(404).render("404", {
            title: "Page Not Found"
        });

    }

    try {

        // finds the animal using its ID and deletes the record
        const animal = await Animal.findByIdAndDelete(req.params.id);

        // checks if an animal was found and deleted
        if (!animal) {

            // displays the 404 page if the record does not exist
            return res.status(404).render("404", {
                title: "Page Not Found"
            });

        }

        // returns to the homepage with a success message
        res.redirect("/?success=deleted");

    } catch (error) {

        // logs the error if the delete operation fails
        console.log("Error deleting animal:", error);

        // sends a server error response
        res.status(500).send("Error deleting animal");
    }

});


// ROUTE: gets animal statistics grouped by type and habitat
// this route sends JSON data to the category charts
app.get("/api/animals/category-stats", async (req, res) => {

    try {

        // counts the animals for each animal type in MongoDB
        const typeResults = await Animal.aggregate([

            // groups records that have the same animal type
            {
                $group: {

                    // uses animalType as the group ID
                    _id: "$animalType",

                    // adds 1 for every record in the group
                    count: { $sum: 1 }
                }
            },

            // sorts the animal types by count, highest first
            {
                $sort: {
                    count: -1
                }
            }

        ]);

        // counts the animals for each habitat in MongoDB
        const habitatResults = await Animal.aggregate([

            // groups records that have the same habitat
            {
                $group: {

                    // uses habitat as the group ID
                    _id: "$habitat",

                    // adds 1 for every record in the group
                    count: { $sum: 1 }
                }
            },

            // sorts the habitats by count, highest first
            {
                $sort: {
                    count: -1
                }
            }

        ]);

        // creates an empty array for the final animal type counts
        const typeCounts = [];

        // creates an empty array for the final habitat counts
        const habitatCounts = [];

        // loops through each animal type returned by MongoDB
        for (let i = 0; i < typeResults.length; i++) {

            // changes the animal type to lowercase for easier checking
            const animalType = typeResults[i]._id.toLowerCase();

            // uses Other as the default category
            let type = "Other";

            // checks which main animal category the record belongs to
            if (animalType.includes("invertebrate")) {

                type = "Invertebrates";

            } else if (animalType.includes("mammal")) {

                type = "Mammals";

            } else if (animalType.includes("fish")) {

                type = "Fish";

            } else if (animalType.includes("amphibian")) {

                type = "Amphibians";
            }

            // tracks whether this category is already in the array
            let typeFound = false;

            // loops through the categories already stored
            for (let j = 0; j < typeCounts.length; j++) {

                // checks if the category has already been added
                if (typeCounts[j]._id === type) {

                    // adds this count to the existing category
                    typeCounts[j].count += typeResults[i].count;

                    // marks the category as found
                    typeFound = true;
                }

            }

            // adds a new category if it was not already found
            if (typeFound === false) {

                typeCounts.push({

                    // stores the category name
                    _id: type,

                    // stores the number of animals in this category
                    count: typeResults[i].count
                });

            }

        }


        // loops through each habitat returned by MongoDB
        for (let i = 0; i < habitatResults.length; i++) {

            // changes the habitat to lowercase for easier checking
            const habitat = habitatResults[i]._id.toLowerCase();

            // uses Other as the default habitat category
            let habitatType = "Other";

            // checks whether the habitat is a desert
            if (habitat.includes("desert")) {

                habitatType = "Desert";

                // checks for ocean, sea or marine habitats
            } else if (
                habitat.includes("ocean") ||
                habitat.includes("sea") ||
                habitat.includes("marine")
            ) {

                habitatType = "Ocean";

                // checks for polar, Arctic or Antarctic habitats
            } else if (
                habitat.includes("polar") ||
                habitat.includes("antarctic") ||
                habitat.includes("arctic") ||
                habitat.includes("ice")
            ) {

                habitatType = "Polar";
            }

            // tracks whether this habitat category already exists
            let habitatFound = false;

            // loops through the habitat categories already stored
            for (let j = 0; j < habitatCounts.length; j++) {

                // checks if this habitat category has already been added
                if (habitatCounts[j]._id === habitatType) {

                    // adds this count to the existing habitat category
                    habitatCounts[j].count += habitatResults[i].count;

                    // marks the habitat as found
                    habitatFound = true;
                }

            }

            // adds a new habitat if it was not already found
            if (habitatFound === false) {

                habitatCounts.push({

                    // stores the habitat category name
                    _id: habitatType,

                    // stores the number of animals in this habitat
                    count: habitatResults[i].count
                });

            }

        }


        // sorts the animal type categories by count
        // b.count - a.count puts the highest count first
        typeCounts.sort(function (a, b) {
            return b.count - a.count;
        });

        // sorts the habitat categories by count
        habitatCounts.sort(function (a, b) {
            return b.count - a.count;
        });

        // sends both sets of category statistics to the browser
        res.json({
            typeCounts: typeCounts,
            habitatCounts: habitatCounts
        });

    } catch (error) {

        // logs the error if the category statistics cannot be loaded
        console.log("Error retrieving category statistics:", error);

        // sends an error response to the frontend
        res.status(500).json({
            error: "Could not retrieve category statistics"
        });

    }

});


// catches any URL that does not match the routes above
app.use((req, res) => {

    // sends the custom 404 page
    res.status(404).render("404", {
        title: "Page Not Found"
    });

});


// connects to MongoDB before starting the server
mongoose.connect(dbURI)

    // runs this code if the DB connection is successful
    .then(() => {

        // confirms the connection in the terminal
        console.log("MongoDB connected successfully!");

        // starts the Express server
        app.listen(PORT, "localhost", () => {

            // displays the local server URL
            console.log(`Server started on http://localhost:${PORT}`);

        });

    })

    // runs this code if the DB connection fails
    .catch((error) => {

        // logs the connection error
        console.log("MongoDB connection error:", error);

    });