import type { ExcalidrawTableElement } from "@excalidraw/element/types";

export interface TableCellCoords {
  row: number;
  column: number;
}

/**
 * Get the cell coordinates from a point within a table element
 */
export const getCellFromPoint = (
  tableElement: ExcalidrawTableElement,
  x: number,
  y: number,
): TableCellCoords | null => {
  // Convert to local coordinates relative to the table
  const localX = x - tableElement.x;
  const localY = y - tableElement.y;

  // Check if point is within table bounds
  if (
    localX < 0 ||
    localY < 0 ||
    localX > tableElement.width ||
    localY > tableElement.height
  ) {
    return null;
  }

  // Find the column
  let column = 0;
  let currentX = 0;
  while (column < tableElement.columns - 1) {
    if (localX <= currentX + tableElement.columnWidths[column]) {
      break;
    }
    currentX += tableElement.columnWidths[column];
    column++;
  }

  // Find the row
  let row = 0;
  let currentY = 0;
  while (row < tableElement.rows - 1) {
    if (localY <= currentY + tableElement.rowHeights[row]) {
      break;
    }
    currentY += tableElement.rowHeights[row];
    row++;
  }

  return { row, column };
};

/**
 * Get the bounding box of a cell
 */
export const getCellBounds = (
  tableElement: ExcalidrawTableElement,
  row: number,
  column: number,
): { x: number; y: number; width: number; height: number } | null => {
  if (
    row < 0 ||
    row >= tableElement.rows ||
    column < 0 ||
    column >= tableElement.columns
  ) {
    return null;
  }

  let x = tableElement.x;
  for (let c = 0; c < column; c++) {
    x += tableElement.columnWidths[c];
  }

  let y = tableElement.y;
  for (let r = 0; r < row; r++) {
    y += tableElement.rowHeights[r];
  }

  return {
    x,
    y,
    width: tableElement.columnWidths[column],
    height: tableElement.rowHeights[row],
  };
};

/**
 * Check if two cell coordinates are equal
 */
export const areCellsEqual = (
  cell1: TableCellCoords,
  cell2: TableCellCoords,
): boolean => {
  return cell1.row === cell2.row && cell1.column === cell2.column;
};

/**
 * Get the range of cells between two cell coordinates (for multi-selection)
 */
export const getCellRange = (
  start: TableCellCoords,
  end: TableCellCoords,
): TableCellCoords[] => {
  const minRow = Math.min(start.row, end.row);
  const maxRow = Math.max(start.row, end.row);
  const minColumn = Math.min(start.column, end.column);
  const maxColumn = Math.max(start.column, end.column);

  const cells: TableCellCoords[] = [];
  for (let row = minRow; row <= maxRow; row++) {
    for (let column = minColumn; column <= maxColumn; column++) {
      cells.push({ row, column });
    }
  }
  return cells;
};

/**
 * Check if a cell is in the given selection
 */
export const isCellSelected = (
  cell: TableCellCoords,
  selectedCells: readonly TableCellCoords[],
): boolean => {
  return selectedCells.some((selectedCell) =>
    areCellsEqual(cell, selectedCell),
  );
};