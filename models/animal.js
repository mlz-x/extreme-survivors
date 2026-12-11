// imports mongoose so the app can work with MongoDB
const mongoose = require("mongoose");

// gets the schema func from mongoose
const Schema = mongoose.Schema;

// allows accented letters, spaces, apostrophes and hyphens
// "u" flag allows the regex to support Unicode characters
const lettersOnly = /^[\p{L}\p{M}][\p{L}\p{M}\s'-]*$/u;

// creates the schema that defines an animal record
const animalSchema = new Schema({
    // stores the animal's common name
    name: {
        // the value must be stored as text
        type: String,
        // makes this field compulsory
        required: [true, "Animal name is required"],
        // removes spaces from the start and end
        trim: true,
        // sets the minimum number of characters
        minlength: 2,
        // sets the maximum number of characters
        maxlength: 80,
        // checks that the name matches the lettersOnly regex
        match: [lettersOnly, "Animal name must contain letters only"]
    },

    // stores the animals scientific name
    scientificName: {
        // scientific names are stored as text
        type: String,
        // requires a scientific name for every animal
        required: [true, "Scientific name is required"],
        // removes extra spaces from the start and end
        trim: true,
        // scientific names must contain at least 2 characters
        minlength: 2,
        // limits scientific names to 120 characters
        maxlength: 120,
        // checks the scientific name using the regex
        match: [lettersOnly, "Scientific name must contain letters only"]
    },

    // stores the animals type or category
    animalType: {
        // stores the category as text
        type: String,
        // makes the animal type compulsory
        required: [true, "Animal type is required"],
        // removes spaces from the start and end
        trim: true,
        // sets the minimum len
        minlength: 2,
        // sets the maximum len
        maxlength: 50,
        // checks that the category contains allowed characters
        match: [lettersOnly, "Animal type must contain letters only"]
    },

    // stores the habitat
    habitat: {
        // stores the habitat as text
        type: String,
        // every animal must have a habitat
        required: [true, "Habitat is required"],
        // removes spaces from the start and end
        trim: true,
        // sets the minimum len
        minlength: 2,
        // sets the maximum len
        maxlength: 100,
        // checks the habitat using the regex
        match: [/^[\p{L}\p{M}][\p{L}\p{M}\s,'-]*$/u, "Habitat contains invalid characters"]
    },

    // stores information about how the animal survives
    survivalMethod: {
        // stores the survival method as text
        type: String,
        // makes this field compulsory
        required: [true, "Survival method is required"],
        // removes spaces from the start and end
        trim: true,
        // requires at least 10 characters
        minlength: 10,
        // prevents the field from becoming too long
        maxlength: 1000
    },

    // stores a longer description of the animal
    description: {
        // stores the description as text
        type: String,
        // makes the description compulsory
        required: [true, "Description is required"],
        // removes spaces from the start and end
        trim: true,
        // requires at least 10 chars
        minlength: 10,
        // limits the description to 1500 chars
        maxlength: 1500
    },

    // stores the animals image URL or local image path
    image: {
        // stores the image location as text
        type: String,
        // every animal must have an image location
        required: [true, "Image is required"],
        // removes spaces from the start and end
        trim: true,
        // limits the image location to 500 characters
        maxlength: 500,
        // adds a custom validation rule for the image location
        validate: {
            // checks whether the value is a web URL or local image path
            validator: function (value) {
                // allows http/https URLs or files inside /images
                return /^(https?:\/\/.+|\/images\/[^/\\]+)$/.test(value);
            },
            // message shown if img URL is invalid
            message: "Please enter a valid image URL or local image path"
        }
    }
    // adds createdAt and updatedAt dates to each animal record
}, { timestamps: true });

// creates the Animal model using the animal schema
const Animal = mongoose.model("Animal", animalSchema);

// exports the model so it can be used in app.js and other files
module.exports = Animal;