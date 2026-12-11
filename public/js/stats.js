
// finds the chart canvases and period selector
const canvas = document.getElementById("postsChart");
const typeCanvas = document.getElementById("typeChart");
const habitatCanvas = document.getElementById("habitatChart");
const periodSel = document.getElementById("period");
const statusEl = document.getElementById("status");

// stores the charts
let postsChart = null;
let typeChart = null;
let habitatChart = null;


// draws or updates the animals added chart
function drawPostsChart(labels, data) {

    if (postsChart) {

        postsChart.data.labels = labels;
        postsChart.data.datasets[0].data = data;

        postsChart.update();

        return;
    }

    postsChart = new Chart(canvas, {

        type: "bar",

        data: {
            labels: labels,
            datasets: [{
                label: "Animals added",
                data: data
            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            },

            plugins: {
                title: {
                    display: true,
                    text: "Animals added to the archive"
                },

                legend: {
                    display: false
                }
            }
        }
    });
}


// fills in missing days, weeks or months with zero
function fillPeriods(counts, period) {

    const byStart = {};

    counts.forEach(c => {
        byStart[c.start] = c.count;
    });

    const labels = [];
    const data = [];

    const d = new Date(counts[0].start + "T00:00:00Z");
    const last = new Date(counts[counts.length - 1].start + "T00:00:00Z");

    while (d <= last) {

        const key = d.toISOString().slice(0, 10);

        labels.push(key);
        data.push(byStart[key] || 0);

        if (period === "day") {
            d.setUTCDate(d.getUTCDate() + 1);
        }

        if (period === "week") {
            d.setUTCDate(d.getUTCDate() + 7);
        }

        if (period === "month") {
            d.setUTCMonth(d.getUTCMonth() + 1);
        }
    }

    return { labels, data };
}


// retrieves statistics for animals added over time
async function loadStats(period) {

    statusEl.textContent = "Loading statistics...";

    try {

        const res = await fetch(`/api/animals/stats?period=${period}`);

        if (!res.ok) {
            throw new Error(`Server replied ${res.status}`);
        }

        const { counts } = await res.json();

        if (counts.length === 0) {

            // clears the previous chart if this period has no results
            if (postsChart) {
                postsChart.data.labels = [];
                postsChart.data.datasets[0].data = [];
                postsChart.update();
            }

            statusEl.textContent = "No animals have been added for this period.";
            return;
        }

        const { labels, data } = fillPeriods(counts, period);

        drawPostsChart(labels, data);

        statusEl.textContent = `${labels.length} ${period}(s) shown`;

    } catch (err) {

        statusEl.textContent =
            `Could not load chart data (${err.message}).`;

    }
}


// creates the Animals by Type pie chart
function drawTypeChart(counts) {

    const labels = counts.map(item => item._id);
    const data = counts.map(item => item.count);

    typeChart = new Chart(typeCanvas, {

        type: "pie",

        data: {
            labels: labels,

            datasets: [{
                label: "Animals by Type",
                data: data,

                backgroundColor: [
                    "#65d6c4",
                    "#f4a261",
                    "#6ca6cd",
                    "#c792ea",
                    "#a8b5bd"
                ],

                borderColor: "#102b34",
                borderWidth: 3
            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                title: {
                    display: true,
                    text: "Animals by Type"
                },

                legend: {
                    position: "right"
                }
            }
        }
    });
}


// creates the Animals by Habitat bar chart
function drawHabitatChart(counts) {

    const labels = counts.map(item => item._id);
    const data = counts.map(item => item.count);

    // assigns a colour based on each habitat
    const habitatColours = {
        Desert: "#d9a441",
        Ocean: "#3498db",
        Polar: "#e8f1f2",
        Other: "#84949b"
    };

    // gives each habitat its matching colour
    const barColours = labels.map(habitat => {
        return habitatColours[habitat] || "#84949b";
    });

    habitatChart = new Chart(habitatCanvas, {

        type: "bar",

        data: {
            labels: labels,

            datasets: [{
                label: "Number of animals",
                data: data,
                backgroundColor: barColours,
                borderColor: barColours,
                borderWidth: 1,
                borderRadius: 6
            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true,

                    ticks: {
                        precision: 0
                    },

                    title: {
                        display: true,
                        text: "Number of animals"
                    }
                },

                x: {
                    title: {
                        display: true,
                        text: "Habitat"
                    }
                }
            },

            plugins: {
                title: {
                    display: true,
                    text: "Animals by Habitat"
                },

                legend: {
                    display: false
                }
            }
        }
    });
}


// retrieves animal type and habitat statistics
async function loadCategoryStats() {

    try {

        const res = await fetch("/api/animals/category-stats");

        if (!res.ok) {
            throw new Error(`Server replied ${res.status}`);
        }

        const result = await res.json();

        drawTypeChart(result.typeCounts);
        drawHabitatChart(result.habitatCounts);

    } catch (err) {

        console.log("Error loading category statistics:", err);

    }
}


// reloads the chart when the visitor changes the period
periodSel.addEventListener("change", () => {
    loadStats(periodSel.value);
});


// loads all three charts when the page opens
loadStats(periodSel.value);
loadCategoryStats();
