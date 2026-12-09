
require("dotenv").config();

const mongoose = require("mongoose");
const Animal = require("../models/animal");

// adds the animal records to the database
async function seedAnimals() {

    // connects to the mongodb database
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Connected to MongoDB");

    // stores the information for each animal
    const animals = [

        {
            name: "Tardigrade",
            scientificName: "Ramazzottius varieornatus",
            animalType: "Microscopic invertebrate",
            habitat: "Moss, lichen and freshwater environments",
            survivalMethod: "Cryptobiosis",
            description: "Tardigrades are microscopic animals known for their ability to survive extreme environmental conditions. When their surroundings become unsuitable, they can enter a dormant state called cryptobiosis. During this process, they lose most of their body water and greatly reduce their metabolic activity.",
            image: "/images/tardigrade.jpg"
        },

        {
            name: "Pompeii worm",
            scientificName: "Alvinella pompejana",
            animalType: "Marine worm",
            habitat: "Deep-sea hydrothermal vents in the Pacific Ocean",
            survivalMethod: "Heat tolerance",
            description: "The Pompeii worm lives near deep-sea hydrothermal vents, where extremely hot water escapes from the ocean floor. It survives these conditions through adaptations that allow it to tolerate high temperatures. It also has a relationship with bacteria living on its body.",
            image: "/images/pompeii-worm.jpg"
        },

        {
            name: "Antarctic icefish",
            scientificName: "Chionodraco rastrospinosus",
            animalType: "Fish",
            habitat: "Cold waters surrounding Antarctica",
            survivalMethod: "Antifreeze proteins",
            description: "The Antarctic icefish lives in freezing Southern Ocean waters. It produces special antifreeze proteins that prevent ice crystals from growing inside its body. Some icefish species also lack haemoglobin, giving their blood an unusual pale appearance.",
            image: "/images/antarctic-icefish.jpg"
        },

        {
            name: "Saharan silver ant",
            scientificName: "Cataglyphis bombycina",
            animalType: "Insect",
            habitat: "Sahara Desert, North Africa",
            survivalMethod: "Heat resistance and reflective body hairs",
            description: "The Saharan silver ant searches for food in one of the hottest environments on Earth. Its reflective silver hairs help reflect sunlight and release heat. It can also move quickly across the hot desert surface to reduce the time it spends exposed to extreme temperatures.",
            image: "/images/saharan-silver-ant.jpg"
        },

        {
            name: "Wood frog",
            scientificName: "Lithobates sylvaticus",
            animalType: "Amphibian",
            habitat: "Forests and wetlands across North America",
            survivalMethod: "Freeze tolerance",
            description: "The wood frog can survive having much of its body frozen during winter. It produces high concentrations of glucose that help protect its cells from damage caused by freezing. Its heart and breathing can temporarily stop while it remains frozen.",
            image: "/images/wood-frog.jpg"
        },

        {
            name: "Naked mole-rat",
            scientificName: "Heterocephalus glaber",
            animalType: "Mammal",
            habitat: "Underground tunnels in East Africa",
            survivalMethod: "Low-oxygen tolerance",
            description: "The naked mole-rat lives in underground colonies where oxygen levels can become extremely low. It has unusual adaptations that allow it to tolerate low-oxygen conditions better than most mammals. It also lives in a highly organised social structure.",
            image: "/images/naked-mole-rat.jpg"
        },

        {
            name: "African lungfish",
            scientificName: "Protopterus annectens",
            animalType: "Fish",
            habitat: "Freshwater rivers, lakes and swamps in Africa",
            survivalMethod: "Aestivation",
            description: "The African lungfish can survive droughts when its freshwater habitat dries up. It buries itself in mud and produces a protective mucus cocoon. It can remain dormant for extended periods and breathe air using its lungs until water returns.",
            image: "/images/african-lungfish.jpg"
        },

        {
            name: "Himalayan jumping spider",
            scientificName: "Euophrys omnisuperstes",
            animalType: "Arachnid",
            habitat: "High-altitude Himalayan mountain regions",
            survivalMethod: "Adaptation to extreme altitude and cold",
            description: "The Himalayan jumping spider is known for living at extremely high altitudes. It has been recorded in the Himalayan mountain region, where temperatures are low and oxygen is limited. It hunts small insects and other tiny animals in this harsh environment.",
            image: "/images/himalayan-jumping-spider.jpg"
        },

        {
            name: "Arctic ground squirrel",
            scientificName: "Urocitellus parryii",
            animalType: "Mammal",
            habitat: "Arctic tundra in Alaska and northern Canada",
            survivalMethod: "Extreme hibernation",
            description: "The Arctic ground squirrel survives the freezing Arctic winter through an extraordinary form of hibernation. Its body temperature can fall below the freezing point of water, while its metabolism slows dramatically. It periodically warms up before returning to its deeply dormant state.",
            image: "/images/arctic-ground-squirrel.jpg"
        },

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

    // inserts all ten animals into the database
    const result = await Animal.insertMany(animals);

    console.log(`${result.length} animals inserted successfully`);

}

// runs the function and disconnects from mongodb when finished
seedAnimals()
    .catch(error => console.log("Seeding error:", error))
    .finally(() => mongoose.disconnect());
