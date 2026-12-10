
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// checks that a value contains letters, spaces, apostrophes or hyphens
const lettersOnly = /^[\p{L}\p{M}][\p{L}\p{M}\s'-]*$/u;

// creates schema for the animals
const animalSchema = new Schema({

    // stores the common name of the animal
    name: {
        type: String,
        required: [true, "Animal name is required"],
        trim: true,
        minlength: 2,
        maxlength: 80,
        match: [lettersOnly, "Animal name must contain letters only"]
    },

    // stores the scientific name of the animal
    scientificName: {
        type: String,
        required: [true, "Scientific name is required"],
        trim: true,
        minlength: 2,
        maxlength: 120,
        match: [lettersOnly, "Scientific name must contain letters only"]
    },

    // stores the type of animal, for example mammal or fish
    animalType: {
        type: String,
        required: [true, "Animal type is required"],
        trim: true,
        minlength: 2,
        maxlength: 50,
        match: [lettersOnly, "Animal type must contain letters only"]
    },

    // stores the environment where the animal lives
    habitat: {
        type: String,
        required: [true, "Habitat is required"],
        trim: true,
        minlength: 2,
        maxlength: 100,
        match: [lettersOnly, "Habitat must contain letters only"]
    },

    // explains the animal's survival method
    survivalMethod: {
        type: String,
        required: [true, "Survival method is required"],
        trim: true,
        minlength: 10,
        maxlength: 1000
    },

    // stores a description of the animal
    description: {
        type: String,
        required: [true, "Description is required"],
        trim: true,
        minlength: 10,
        maxlength: 1500
    },

    // stores the path to the animal's image
    image: {
        type: String,
        required: [true, "Image is required"],
        trim: true,
        maxlength: 500,
        validate: {
            validator: function (value) {
                return /^(https?:\/\/.+|\/images\/[^/\\]+)$/.test(value);
            },
            message: "Please enter a valid image URL or local image path"
        }
    }

    // automatically records when an animal is created or updated
}, { timestamps: true });

// creates the animal model using the schema
const Animal = mongoose.model("Animal", animalSchema);

// exports the model so it can be used in other files
module.exports = Animal;