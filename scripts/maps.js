export const mapSets = {
  easy: [
    [
      "#########",
      "#..T..X.#",
      "#...##..#",
      "#.B..E..#",
      "#..B.#..#",
      "#..P...T#",
      "#.......#",
      "#########",
    ],
    [
      "#########",
      "#P..#..X#",
      "#..B#...#",
      "#..T..E.#",
      "#...#...#",
      "#T..#.B.#",
      "#.......#",
      "#########",
    ],
    [
      "#########",
      "#P..#..X#",
      "#.B.#...#",
      "#..#T#..#",
      "#.##..#.#",
      "#....B..#",
      "#...E...#",
      "#T..#...#",
      "#########",
    ],
  ],
  normal: [
    [
      "###########",
      "#P..#..T..#",
      "#.B.#.##..#",
      "#..T.B....#",
      "#..#E.#.T.#",
      "#..B..#...#",
      "#.....#X..#",
      "###########",
    ],
    [
      "###########",
      "#P....T...#",
      "#.###.#.#.#",
      "#..B..B..T#",
      "#.#.#E#.#.#",
      "#..T....BX#",
      "#.....#...#",
      "###########",
    ],
    [
      "###########",
      "#P....B..T#",
      "#.#.#.#.#.#",
      "#.B..T....#",
      "#.#.#E#.#X#",
      "#..T..#.B.#",
      "#..#..#...#",
      "###########",
    ],
  ],
  hard: [
    [
      "#############",
      "#P..#....T..#",
      "#.#.#..#B#B.#",
      "#.....B.....#",
      "#..##.T#.##.#",
      "#T..#E#..#X.#",
      "#.##...#.##.#",
      "#..B...T....#",
      "#############",
    ],
    [
      "#############",
      "#P..#T......#",
      "#.#.#.#.#.#.#",
      "#..B...B..#T#",
      "#####...###.#",
      "#..#E##..B.X#",
      "#T.B........#",
      "#..#.##.#.###",
      "#....T..#...#",
      "#############",
    ],
    [
      "#############",
      "#P..#..##..T#",
      "#.#.B......##",
      "#..T..B....X#",
      "#.#####..##.#",
      "#..E...B....#",
      "#.###.#.###.#",
      "#T...B...T..#",
      "#############",
    ],
  ],
};

export function parseMapLayout(layoutRows) {
  const data = {
    baseLayout: [],
    boxes: [],
    targets: [],
    playerStart: null,
    playerPortal: null,
    enemyStart: null,
  };

  // Walk each character of the given textual map representation and
  // extract semantic elements. The parser converts the map into a
  // `baseLayout` string grid where walls are '#' and floors are '.'.
  // Other letters are recorded into their respective arrays and the
  // baseLayout stores a '.' in their place.
  layoutRows.forEach((row, rowIndex) => {
    const normalized = row
      .split("")
      .map((char, colIndex) => {
        switch (char) {
          case "#":
            return "#";
          case "B":
            data.boxes.push({ row: rowIndex, col: colIndex });
            return ".";
          case "T":
            data.targets.push({ row: rowIndex, col: colIndex });
            return ".";
          case "P":
            data.playerStart = { row: rowIndex, col: colIndex };
            return ".";
          case "X":
            data.playerPortal = { row: rowIndex, col: colIndex };
            return ".";
          case "E":
            // if (!data.enemyStart) {
              data.enemyStart = { row: rowIndex, col: colIndex };
            // }
            return ".";
          default:
            return ".";
        }
      })
      .join("");
    data.baseLayout.push(normalized);
  });
  
  if (!data.playerStart) {
    data.playerStart = data.playerPortal ?? findFirstWalkable(data.baseLayout);
  }
  if (!data.playerPortal) {
    data.playerPortal = data.playerStart;
  }

  return data;
}

function findFirstWalkable(layout) {
  for (let row = 0; row < layout.length; row++) {
    for (let col = 0; col < layout[row].length; col++) {
      if (layout[row][col] !== "#") {
        return { row, col };
      }
    }
  }
  return { row: 1, col: 1 };
}
