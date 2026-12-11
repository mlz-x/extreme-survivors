
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

// checks that a value starts with a letter and only uses letters, spaces or hyphens
const lettersOnly = /^[\p{L}\p{M}][\p{L}\p{M}\s'-]*$/u;

// creates the schema for animals
const animalSchema = new Schema({

    // stores the animal's common name
    name: {
        type: String,
        required: [true, "Animal name is required"],
        trim: true,
        minlength: 2,
        maxlength: 80,
        match: [lettersOnly, "Animal name must contain letters only"]
    },

    // stores the animal's scientific name
    scientificName: {
        type: String,
        required: [true, "Scientific name is required"],
        trim: true,
        minlength: 2,
        maxlength: 120,
        match: [lettersOnly, "Scientific name must contain letters only"]
    },

    // stores the animal type
    animalType: {
        type: String,
        required: [true, "Animal type is required"],
        trim: true,
        minlength: 2,
        maxlength: 50,
        match: [lettersOnly, "Animal type must contain letters only"]
    },

    // stores where the animal lives
    habitat: {
        type: String,
        required: [true, "Habitat is required"],
        trim: true,
        minlength: 2,
        maxlength: 100,
        match: [lettersOnly, "Habitat must contain letters only"]
    },

    // stores how the animal survives
    survivalMethod: {
        type: String,
        required: [true, "Survival method is required"],
        trim: true,
        minlength: 10,
        maxlength: 1000
    },

    // stores the animal description
    description: {
        type: String,
        required: [true, "Description is required"],
        trim: true,
        minlength: 10,
        maxlength: 1500
    },

    // stores the animal image URL or path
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

// adds createdAt and updatedAt automatically
}, { timestamps: true });

// creates the Animal model
const Animal = mongoose.model("Animal", animalSchema);

// makes the model available to app.js
module.exports = Animal;
