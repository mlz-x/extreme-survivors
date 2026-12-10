
// waits until the webpage has finished loading
window.onload = function () {

    // gets the search input
    var searchInput = document.getElementById("search");

    // checks whether the search input exists
    if (searchInput) {

        // sets the maximum search length to 50 characters
        searchInput.maxLength = 50;

        // adds an event that checks the input whenever the user types
        searchInput.addEventListener("input", function () {

            // removes anything that is not a letter, space or hyphen
            this.value = this.value.replace(/[^A-Za-z -]/g, "");

            // limits the search to 50 characters
            this.value = this.value.substring(0, 50);

        });

    }

    // gets all the expand buttons on the homepage
    var expandButtons = document.getElementsByClassName("expand-button");

    // loops through each expand button
    for (var i = 0; i < expandButtons.length; i++) {

        // adds a click event to the current button
        expandButtons[i].addEventListener("click", function () {

            // gets the animal information section containing this button
            var animalInformation = this.parentElement;

            // gets the additional details for this animal
            var animalDetails = animalInformation.getElementsByClassName("animal-details")[0];

            // checks whether the additional information is currently hidden
            if (animalDetails.hidden === true) {

                // displays the additional animal information
                animalDetails.hidden = false;

                // changes the button text to collapse
                this.textContent = "Show less";

                // updates the button accessibility state
                this.setAttribute("aria-expanded", "true");

            } else {

                // hides the additional animal information
                animalDetails.hidden = true;

                // changes the button text back to explore animal
                this.textContent = "Explore animal";

                // updates the button accessibility state
                this.setAttribute("aria-expanded", "false");

            }

        });

    }

    // gets the carousel elements
    var carouselTrack = document.getElementsByClassName("carousel-track")[0];
    var carouselSlides = document.getElementsByClassName("carousel-slide");
    var carouselDots = document.getElementsByClassName("carousel-dot");

    // gets the previous and next buttons
    var previousButton = document.getElementById("previous-slide");
    var nextButton = document.getElementById("next-slide");

    // checks whether the carousel exists
    if (!carouselTrack || !previousButton || !nextButton) {
        return;
    }

    // stores the currently selected slide
    var currentSlide = 0;

    // stores the total number of slides
    var totalSlides = carouselSlides.length;

    // collapses all expanded animal cards
    function collapseAnimalCards() {

        // gets all additional animal information sections
        var animalDetails = document.getElementsByClassName("animal-details");

        // loops through all animal detail sections
        for (var i = 0; i < animalDetails.length; i++) {

            // hides the additional animal information
            animalDetails[i].hidden = true;

            // gets the expand button belonging to this animal
            var animalInformation = animalDetails[i].parentElement;
            var expandButton = animalInformation.getElementsByClassName("expand-button")[0];

            // resets the button text
            expandButton.textContent = "Explore animal";

            // updates the button accessibility state
            expandButton.setAttribute("aria-expanded", "false");

        }

    }

    // displays the selected carousel slide
    function showSlide(slideNumber) {

        // checks that the requested slide exists
        if (slideNumber < 0 || slideNumber >= totalSlides) {
            return;
        }

        // collapses expanded animal cards before changing slides
        collapseAnimalCards();

        // updates the current slide number
        currentSlide = slideNumber;

        // moves the carousel to the selected slide
        carouselTrack.style.transform = "translateX(-" + (currentSlide * 100) + "%)";

        // updates the navigation dots
        for (var i = 0; i < carouselDots.length; i++) {

            // highlights the selected navigation dot
            if (i === currentSlide) {

                carouselDots[i].classList.add("active");
                carouselDots[i].setAttribute("aria-current", "true");

            } else {

                // removes the highlight from the other dots
                carouselDots[i].classList.remove("active");
                carouselDots[i].setAttribute("aria-current", "false");

            }

        }

        // disables the previous button on the first slide
        previousButton.disabled = currentSlide === 0;

        // disables the next button on the final slide
        nextButton.disabled = currentSlide === totalSlides - 1;

    }

    // moves to the previous slide when clicked
    previousButton.addEventListener("click", function () {

        showSlide(currentSlide - 1);

    });

    // moves to the next slide when clicked
    nextButton.addEventListener("click", function () {

        showSlide(currentSlide + 1);

    });

    // adds click events to all navigation dots
    for (var i = 0; i < carouselDots.length; i++) {

        // adds a click event to the current dot
        carouselDots[i].addEventListener("click", function () {

            // gets the slide number stored in the button
            var slideNumber = parseInt(this.getAttribute("data-slide"));

            // moves to the selected slide
            showSlide(slideNumber);

        });

    }

    // allows visitors to navigate using the keyboard arrow keys
    document.addEventListener("keydown", function (event) {

        // checks whether the visitor pressed the right arrow key
        if (event.key === "ArrowRight") {

            event.preventDefault();
            showSlide(currentSlide + 1);

        }

        // checks whether the visitor pressed the left arrow key
        if (event.key === "ArrowLeft") {

            event.preventDefault();
            showSlide(currentSlide - 1);

        }

    });

    // displays the first slide when the page loads
    showSlide(0);

};
