
const mongoose = require("mongoose"); //must use mongoose import as "mongoose"
const Schema = mongoose.Schema; // creates a new schema object

// creates schema for the animals
const animalSchema = new Schema({

    // stores the common name of the animal
    name: {
        type: String,
        required: true
    },

    // stores the scientific name of the animal
    scientificName: {
        type: String,
        required: true
    },

    // store the type of animal, for example mammal or fish
    animalType: {
        type: String,
        required: true
    },

    // stores the environment where the animal lives
    habitat: {
        type: String,
        required: true
    },

    // explains the animal's survival method
    survivalMethod: {
        type: String,
        required: true
    },

    // stores a description of the animal
    description: {
        type: String,
        required: true
    },

    // stores the path to the animal's image
    image: {
        type: String,
        required: true
    }

// automatically records when an animal is created or updated
}, { timestamps: true });

// creates the animal model using the schema
const Animal = mongoose.model("Animal", animalSchema);

// exports the model so it can be used in other files
module.exports = Animal;
