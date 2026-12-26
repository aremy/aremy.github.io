import { getRandomInt, isSelected, pickQuestion } from "./timestable.js";

const grid = (done = false) => Array.from({ length: 10 }, () => Array(10).fill(done));

afterEach(() => jest.restoreAllMocks());

test.each([[0, 1], [0.5, 6], [0.9999, 10]])("getRandomInt(10) with random %p gives %p", (random, expected) => {
    jest.spyOn(Math, "random").mockReturnValue(random);
    expect(getRandomInt(10)).toBe(expected);
});

test("only asks questions from the selected tables", () => {
    for (let i = 0; i < 500; i++) {
        const { first, second } = pickQuestion([3, 7], grid());
        expect(isSelected(first, second, [3, 7])).toBe(true);
    }
});

test("asks every question of a table once before repeating", () => {
    const solved = grid();
    const seen = new Set();
    let previous;
    for (let i = 0; i < 19; i++) {
        previous = pickQuestion([10], solved, previous);
        solved[previous.first - 1][previous.second - 1] = true;
        seen.add(`${previous.first}x${previous.second}`);
    }
    expect(seen.size).toBe(19);
});

test("keeps going once everything is solved, without asking twice in a row", () => {
    let previous = { first: 1, second: 1 };
    for (let i = 0; i < 200; i++) {
        const next = pickQuestion([1], grid(true), previous);
        expect(next).not.toEqual(previous);
        previous = next;
    }
});

test("asks the last unsolved question again when it is the only one left", () => {
    const solved = grid(true);
    solved[1][2] = false;
    expect(pickQuestion([2], solved, { first: 2, second: 3 })).toEqual({ first: 2, second: 3 });
});
