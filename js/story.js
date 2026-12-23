/* The opening squares and the three small pictures of the ending.
 * Both use the same data files as the charts they introduce or sum up.
 */

/* ---------- Opening: 100 squares, one for every 100 grades, filled for every A ---------- */

function drawSquares(data) {
    const step = 22, size = 19;
    const slider = document.getElementById("squares-slider");
    const caption = document.getElementById("squares-count");
    const question = caption.textContent;
    const cells = d3.select("#chart-squares").append("svg")
        .attr("viewBox", `0 0 ${step * 10 - 3} ${step * 10 - 3}`)
        .attr("role", "img").attr("aria-label", "100 squares, one for every 100 grades. The filled squares are A grades: 46 in 2006, 58 in 2019, 71 in 2025")
        .selectAll("rect").data(d3.range(100)).join("rect")
        .attr("class", "square")
        .style("--order", i => i)
        .attr("x", i => (i % 10) * step).attr("y", i => (9 - Math.floor(i / 10)) * step) // fills from the bottom up
        .attr("width", size).attr("height", size).attr("rx", 4);

    function show(year) {
        const row = data.find(d => d.year === year);
        const share = row ? Math.round(row.A) : 0;
        cells.classed("is-a", i => i < share);
        if (row) caption.innerHTML = `<b>${share}</b> of 100 grades were an A in ${year}`;
        else caption.textContent = question;
        if (row) slider.value = year;
    }

    onStep("#squares-steps", ({ year }) => show(+year));
    slider.addEventListener("input", () => {
        show(+slider.value);
        slider.setAttribute("aria-valuetext", caption.textContent);
    });
}

draw("#chart-squares", "data/grades_by_year.json", drawSquares);

/* ---------- Ending: two values on one scale for each finding ---------- */

function drawPair(id, { from, to, domain, format, label }) {
    const width = 360, height = 112, y = 62;
    const x = d3.scaleLinear().domain(domain).range([14, width - 14]);
    const svg = makeSvg(id, width, height, label);

    svg.append("line").attr("class", "pair-track").attr("x1", x(domain[0])).attr("x2", x(domain[1])).attr("y1", y).attr("y2", y);
    svg.append("rect").attr("class", "pair-link").attr("x", x(from.value)).attr("width", x(to.value) - x(from.value))
        .attr("y", y - 5).attr("height", 10).call(animate, "right", () => 300);

    [from, to].forEach((d, i) => {
        const side = i ? "start" : "end", nudge = i ? -9 : 9; // text runs outwards, so the two never meet
        svg.append("circle").attr("class", `dot ${d.cls}`).attr("r", 10).attr("cx", x(d.value)).attr("cy", y)
            .call(animate, "pop", () => i * 800);
        svg.append("text").attr("class", "pair-value").attr("x", x(d.value) + nudge).attr("y", y - 22)
            .attr("text-anchor", side).text(format(d.value)).call(animate, "fade", () => 100 + i * 800);
        svg.append("text").attr("class", "pair-name").attr("x", x(d.value) + nudge).attr("y", y + 34)
            .attr("text-anchor", side).text(d.name).call(animate, "fade", () => 100 + i * 800);
    });
}

const whole = v => `${Math.round(v)}%`;
const inYear = (rows, year) => rows.find(d => d.year === year);

draw("#chart-sum-grades", "data/grades_by_year.json", rows => drawPair("#chart-sum-grades", {
    from: { value: inYear(rows, 2006).A, name: "2006", cls: "fill-early" },
    to: { value: inYear(rows, 2025).A, name: "2025", cls: "fill-A" },
    domain: [0, 100], format: whole,
    label: "Share of A grades on a scale from 0 to 100%: 46% in 2006, 71% in 2025",
}));
draw("#chart-sum-averages", "data/gpa_by_year.json", rows => drawPair("#chart-sum-averages", {
    from: { value: inYear(rows, 2006).p50, name: "2006", cls: "fill-early" },
    to: { value: inYear(rows, 2025).p50, name: "2025", cls: "fill-A" },
    domain: [2, 4], format: gpa,
    label: "Typical course average on a scale from 2.0 to 4.0: 3.26 in 2006, 3.65 in 2025",
}));
draw("#chart-sum-degrees", "data/degree_by_state.json", data => {
    const state = name => data.states.find(d => d.state === name).bachelor_or_higher_pct;
    drawPair("#chart-sum-degrees", {
        from: { value: state("West Virginia"), name: "West Virginia", cls: "map-2" },
        to: { value: state("Massachusetts"), name: "Massachusetts", cls: "map-5" },
        domain: [0, 100], format: whole,
        label: "Adults with a degree on a scale from 0 to 100%: 24% in West Virginia, 48% in Massachusetts",
    });
});
