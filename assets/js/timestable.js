const SUCCESS_POINTS = 1;
const MISSED_POINTS = -3;
const NEXT_QUESTION_DELAY = 3000;
const SIZE = 10;

/** solved[i][j] is true once (i + 1) x (j + 1) has been answered correctly */
const solved = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));

let question = { first: 1, second: 1 };
let elapsedSeconds = 0;
let autoNext;
let responseTimer;

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

/**
 * Random integer between 1 and max, both included
 */
export function getRandomInt(max) {
    return Math.floor(Math.random() * max) + 1;
}

/**
 * Is first x second part of the selected tables?
 */
export function isSelected(first, second, tables) {
    return tables.includes(first) || tables.includes(second);
}

/**
 * Pick the next multiplication among the selected tables: the ones not solved yet come first,
 * and the same one is never asked twice in a row.
 *
 * @param {number[]} tables selected tables
 * @param {boolean[][]} solvedGrid
 * @param {{first: number, second: number}} [previous] last question asked
 */
export function pickQuestion(tables, solvedGrid, previous) {
    const all = [];
    solvedGrid.forEach((row, i) => row.forEach((done, j) => {
        if (isSelected(i + 1, j + 1, tables)) {
            all.push({ first: i + 1, second: j + 1, done });
        }
    }));
    const isNew = q => !previous || q.first !== previous.first || q.second !== previous.second;
    const remaining = all.filter(q => !q.done);
    const candidates = [remaining.filter(isNew), remaining, all.filter(isNew)].find(list => list.length > 0);
    const { first, second } = candidates[getRandomInt(candidates.length) - 1];
    return { first, second };
}

function getSelectedTables() {
    return $$("input[name='allowedTables[]']:checked").map(element => Number(element.value));
}

function show(selector, visible) {
    $$(selector).forEach(element => element.classList.toggle("d-none", !visible));
}

function addToNumber(selector, value) {
    $(selector).textContent = Number($(selector).textContent) + value;
}

/**
 * Draw the grid of the multiplications solved so far
 */
function drawSummary() {
    const tables = getSelectedTables();
    const table = document.createElement("table");
    table.classList.add("table", "table-sm", "table-hover", "mb-0");

    const addHeader = (row, text, scope) => {
        const th = document.createElement("th");
        th.scope = scope;
        th.textContent = text;
        row.appendChild(th);
    };

    const header = table.createTHead().insertRow();
    header.insertCell();
    solved.forEach((_, i) => addHeader(header, i + 1, "col"));

    const body = table.createTBody();
    solved.forEach((line, i) => {
        const row = body.insertRow();
        addHeader(row, i + 1, "row");
        line.forEach((done, j) => {
            const icon = document.createElement("i");
            icon.role = "img";
            if (!isSelected(i + 1, j + 1, tables)) {
                icon.className = "bi bi-slash text-info";
                icon.ariaLabel = "non sélectionné";
            } else if (done) {
                icon.className = "bi bi-check text-success";
                icon.ariaLabel = "réussi";
            } else {
                icon.className = "bi bi-dash text-secondary";
                icon.ariaLabel = "à faire";
            }
            row.insertCell().appendChild(icon);
        });
    });
    $("#summary").replaceChildren(table);
}

/**
 * Timer for the amount of time it takes to answer
 */
function startTimer() {
    clearInterval(responseTimer);
    const start = Date.now();
    const update = () => {
        elapsedSeconds = Math.floor((Date.now() - start) / 1000);
        $("#elapsedTime").textContent = `${elapsedSeconds} s`;
    };
    update();
    responseTimer = setInterval(update, 1000);
}

/**
 * Ask a new question
 */
function nextQuestion() {
    clearTimeout(autoNext);
    question = pickQuestion(getSelectedTables(), solved, question);
    $("#first").textContent = question.first;
    $("#second").textContent = question.second;

    show(".hideIfCorrectAnswer", true);
    show(".showIfCorrectAnswer", false);
    show("#resultMissed", false);

    const response = $("#response");
    response.value = "";
    response.disabled = false;
    // the options panel keeps the focus while it is open
    if (!$("#toolbar").classList.contains("show")) {
        response.focus();
    }
    drawSummary();
    startTimer();
}

function correctAnswer() {
    clearInterval(responseTimer);
    solved[question.first - 1][question.second - 1] = true;
    drawSummary();
    $("#response").disabled = true;
    show(".hideIfCorrectAnswer", false);
    show(".showIfCorrectAnswer", true);
    addToNumber("#score", SUCCESS_POINTS);
    $("#reset").focus();
    autoNext = setTimeout(nextQuestion, NEXT_QUESTION_DELAY);
}

function wrongAnswer(value) {
    $("#wrongValue").textContent = value;
    show("#resultMissed", true);
    show("#errorLog", true);
    show("#noErrors", false);
    addToNumber("#score", MISSED_POINTS);
    addToNumber("#errorCount", 1);
}

function logAnswer(value, isCorrect) {
    const entry = document.createElement("div");
    entry.className = isCorrect ? "text-success-emphasis" : "text-danger-emphasis";
    entry.textContent = `${question.first} × ${question.second} ${isCorrect ? "=" : "≠"} ${value} (${elapsedSeconds} s)`;
    $("#log .card").prepend(entry);
    show(".answersLog", true);
}

function init() {
    const tableCheckboxes = $$("input[name='allowedTables[]']");
    tableCheckboxes.forEach(checkbox => checkbox.addEventListener("change", () => {
        // at least one table is needed to ask a question
        if (getSelectedTables().length === 0) {
            checkbox.checked = true;
            return;
        }
        nextQuestion();
    }));

    $("#timestable").addEventListener("submit", event => {
        event.preventDefault();
        const response = $("#response");
        if (response.value === "" || response.disabled) return;

        const value = Number(response.value);
        const isCorrect = value === question.first * question.second;
        logAnswer(value, isCorrect);
        response.value = "";
        if (isCorrect) {
            correctAnswer();
        } else {
            wrongAnswer(value);
            response.focus();
        }
    });
    $("#reset").addEventListener("click", nextQuestion);

    // Back from the options: resume typing, once Bootstrap has restored the focus on its toggle
    $("#toolbar").addEventListener("hidden.bs.offcanvas", () => setTimeout(() => {
        if (!$("#response").disabled) {
            startTimer();
            $("#response").focus();
        }
    }));

    nextQuestion();
}

document.addEventListener("DOMContentLoaded", init);
