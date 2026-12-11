// loads the settings from the .env file
require("dotenv").config();

// imports mongoose to connect to MongoDB
const mongoose = require("mongoose");

// imports the Animal model so records can be inserted
const Animal = require("../models/animal");

// function used to add the sample animals to the DB
async function seedAnimals() {
    // connects to MongoDB using the connection string
    await mongoose.connect(process.env.MONGODB_URI);

    // confirms that the connection was successful
    console.log("Connected to MongoDB");

    // array containing the sample animal records
    const animals = [
        // first record
        {
            // common name of the animal
            name: "Tardigrade",
            // scientific name of the animal
            scientificName: "Ramazzottius varieornatus",
            // category used for the animal type
            animalType: "Microscopic invertebrate",
            // describes where the animal normally lives
            habitat: "Moss, lichen and freshwater environments",
            // explains how the animal survives
            survivalMethod: "Cryptobiosis",
            // gives some background information about the animal
            description: "Tardigrades are microscopic animals known for their ability to survive extreme environmental conditions. When their surroundings become unsuitable, they can enter a dormant state called cryptobiosis. During this process, they lose most of their body water and greatly reduce their metabolic activity.",
            // path to the animal image in the public folder
            image: "/images/tardigrade.jpg"
        },

        // second record
        {
            name: "Pompeii worm",
            scientificName: "Alvinella pompejana",
            animalType: "Marine worm",
            habitat: "Deep-sea hydrothermal vents in the Pacific Ocean",
            survivalMethod: "Heat tolerance",
            description: "The Pompeii worm lives near deep-sea hydrothermal vents, where extremely hot water escapes from the ocean floor. It survives these conditions through adaptations that allow it to tolerate high temperatures. It also has a relationship with bacteria living on its body.",
            image: "/images/pompeii-worm.jpg"
        },

        // third record
        {
            name: "Antarctic icefish",
            scientificName: "Chionodraco rastrospinosus",
            animalType: "Fish",
            habitat: "Cold waters surrounding Antarctica",
            survivalMethod: "Antifreeze proteins",
            description: "The Antarctic icefish lives in freezing Southern Ocean waters. It produces special antifreeze proteins that prevent ice crystals from growing inside its body. Some icefish species also lack haemoglobin, giving their blood an unusual pale appearance.",
            image: "/images/antarctic-icefish.jpg"
        },

        // fourth record
        {
            name: "Saharan silver ant",
            scientificName: "Cataglyphis bombycina",
            animalType: "Insect",
            habitat: "Sahara Desert, North Africa",
            survivalMethod: "Heat resistance and reflective body hairs",
            description: "The Saharan silver ant searches for food in one of the hottest environments on Earth. Its reflective silver hairs help reflect sunlight and release heat. It can also move quickly across the hot desert surface to reduce the time it spends exposed to extreme temperatures.",
            image: "/images/saharan-silver-ant.jpg"
        },

        // fifth record
        {
            name: "Wood frog",
            scientificName: "Lithobates sylvaticus",
            animalType: "Amphibian",
            habitat: "Forests and wetlands across North America",
            survivalMethod: "Freeze tolerance",
            description: "The wood frog can survive having much of its body frozen during winter. It produces high concentrations of glucose that help protect its cells from damage caused by freezing. Its heart and breathing can temporarily stop while it remains frozen.",
            image: "/images/wood-frog.jpg"
        },

        // sixth record
        {
            name: "Naked mole-rat",
            scientificName: "Heterocephalus glaber",
            animalType: "Mammal",
            habitat: "Underground tunnels in East Africa",
            survivalMethod: "Low-oxygen tolerance",
            description: "The naked mole-rat lives in underground colonies where oxygen levels can become extremely low. It has unusual adaptations that allow it to tolerate low-oxygen conditions better than most mammals. It also lives in a highly organised social structure.",
            image: "/images/naked-mole-rat.jpg"
        },

        // seventh record
        {
            name: "African lungfish",
            scientificName: "Protopterus annectens",
            animalType: "Fish",
            habitat: "Freshwater rivers, lakes and swamps in Africa",
            survivalMethod: "Aestivation",
            description: "The African lungfish can survive droughts when its freshwater habitat dries up. It buries itself in mud and produces a protective mucus cocoon. It can remain dormant for extended periods and breathe air using its lungs until water returns.",
            image: "/images/african-lungfish.jpg"
        },

        // eighth record
        {
            name: "Himalayan jumping spider",
            scientificName: "Euophrys omnisuperstes",
            animalType: "Arachnid",
            habitat: "High-altitude Himalayan mountain regions",
            survivalMethod: "Adaptation to extreme altitude and cold",
            description: "The Himalayan jumping spider is known for living at extremely high altitudes. It has been recorded in the Himalayan mountain region, where temperatures are low and oxygen is limited. It hunts small insects and other tiny animals in this harsh environment.",
            image: "/images/himalayan-jumping-spider.jpg"
        },

        // ninth record
        {
            name: "Arctic ground squirrel",
            scientificName: "Urocitellus parryii",
            animalType: "Mammal",
            habitat: "Arctic tundra in Alaska and northern Canada",
            survivalMethod: "Extreme hibernation",
            description: "The Arctic ground squirrel survives the freezing Arctic winter through an extraordinary form of hibernation. Its body temperature can fall below the freezing point of water, while its metabolism slows dramatically. It periodically warms up before returning to its deeply dormant state.",
            image: "/images/arctic-ground-squirrel.jpg"
        },

        // tenth record
        {
            name: "Weddell seal",
            scientificName: "Leptonychotes weddellii",
            animalType: "Marine mammal",
            habitat: "Antarctic coastal waters and sea ice",
            survivalMethod: "Deep diving adaptations",
            description: "The Weddell seal lives in the freezing waters surrounding Antarctica. It can dive to great depths and remain underwater for extended periods. It stores large amounts of oxygen in its blood and muscles, allowing it to continue diving while searching for food beneath the sea ice.",
            image: "/images/weddell-seal.jpg"
        }

    ];
    // inserts all the animal records into MongoDB
    const result = await Animal.insertMany(animals);

    // displays how many records were added in the console
    console.log(`${result.length} animals inserted successfully`);

}
// runs the function that adds the animals
seedAnimals()
    // catches and displays any errors during seeding
    .catch(error => console.log("Seeding error:", error))
    // disconnects from MongoDB when the operation finishes
    .finally(() => mongoose.disconnect());