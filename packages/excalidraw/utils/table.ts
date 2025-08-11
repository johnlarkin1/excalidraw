import type { ExcalidrawTableElement } from "@excalidraw/element/types";
import { 
  RESIZE_HANDLE_SIZE,
  MIN_TABLE_CELL_WIDTH,
  MIN_TABLE_CELL_HEIGHT,
} from "@excalidraw/element";

export interface TableCellCoords {
  row: number;
  column: number;
}

export interface TableResizeState {
  isResizing: boolean;
  resizeHandle: TableResizeHandle | null;
  initialPointerPosition: { x: number; y: number };
  initialDimensions: {
    columnWidths: readonly number[];
    rowHeights: readonly number[];
  };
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

// Resize handle detection types
export type TableResizeType = "row" | "column" | null;
export type TableResizeHandle = {
  type: TableResizeType;
  index: number; // Which row or column border
  cursor: "ns-resize" | "ew-resize";
  bounds: { x: number; y: number; width: number; height: number };
};

/**
 * Detect if a point is over a table resize handle (row or column border)
 */
export const getTableResizeHandle = (
  tableElement: ExcalidrawTableElement,
  x: number,
  y: number,
  handleSize: number = RESIZE_HANDLE_SIZE,
): TableResizeHandle | null => {
  // Convert to local coordinates relative to the table
  const localX = x - tableElement.x;
  const localY = y - tableElement.y;
  
  // Check if point is within table bounds
  // For internal borders, we want to be more restrictive than regular transform handles
  if (
    localX < 0 ||
    localY < 0 ||
    localX > tableElement.width ||
    localY > tableElement.height
  ) {
    return null;
  }

  // Visual handle radius (matches renderElement.ts)
  const handleRadius = 4;
  const extendedDetectionSize = Math.max(handleSize, handleRadius * 2);

  // First priority: Check circular handle zones (more precise)
  // Check column circular handles
  let xOffset = 0;
  const handleCenterY = tableElement.height / 2;
  for (let col = 1; col < tableElement.columns; col++) {
    xOffset += tableElement.columnWidths[col - 1];
    
    const distanceToHandle = Math.sqrt(
      Math.pow(localX - xOffset, 2) + Math.pow(localY - handleCenterY, 2)
    );
    
    if (distanceToHandle <= handleRadius + 6) { // 6px tolerance for easier clicking
      return {
        type: "column",
        index: col - 1,
        cursor: "ew-resize",
        bounds: {
          x: tableElement.x + xOffset - handleRadius,
          y: tableElement.y + handleCenterY - handleRadius,
          width: handleRadius * 2,
          height: handleRadius * 2,
        },
      };
    }
  }
  
  // Check row circular handles
  let yOffset = 0;
  const handleCenterX = tableElement.width / 2;
  for (let row = 1; row < tableElement.rows; row++) {
    yOffset += tableElement.rowHeights[row - 1];
    
    const distanceToHandle = Math.sqrt(
      Math.pow(localX - handleCenterX, 2) + Math.pow(localY - yOffset, 2)
    );
    
    if (distanceToHandle <= handleRadius + 6) { // 6px tolerance for easier clicking
      return {
        type: "row",
        index: row - 1,
        cursor: "ns-resize",
        bounds: {
          x: tableElement.x + handleCenterX - handleRadius,
          y: tableElement.y + yOffset - handleRadius,
          width: handleRadius * 2,
          height: handleRadius * 2,
        },
      };
    }
  }

  // Second priority: Check traditional line zones for backwards compatibility
  xOffset = 0;
  for (let col = 1; col < tableElement.columns; col++) {
    xOffset += tableElement.columnWidths[col - 1];
    
    if (
      localX >= xOffset - handleSize / 2 &&
      localX <= xOffset + handleSize / 2 &&
      localY >= 0 &&
      localY <= tableElement.height
    ) {
      return {
        type: "column",
        index: col - 1,
        cursor: "ew-resize",
        bounds: {
          x: tableElement.x + xOffset - handleSize / 2,
          y: tableElement.y - handleSize / 2,
          width: handleSize,
          height: tableElement.height + handleSize,
        },
      };
    }
  }

  yOffset = 0;
  for (let row = 1; row < tableElement.rows; row++) {
    yOffset += tableElement.rowHeights[row - 1];
    
    if (
      localY >= yOffset - handleSize / 2 &&
      localY <= yOffset + handleSize / 2 &&
      localX >= 0 &&
      localX <= tableElement.width
    ) {
      return {
        type: "row",
        index: row - 1,
        cursor: "ns-resize",
        bounds: {
          x: tableElement.x - handleSize / 2,
          y: tableElement.y + yOffset - handleSize / 2,
          width: tableElement.width + handleSize,
          height: handleSize,
        },
      };
    }
  }

  return null;
};

/**
 * Check if a point is over any table resize handle
 */
export const isPointOverTableResizeHandle = (
  tableElement: ExcalidrawTableElement,
  x: number,
  y: number,
  handleSize: number = RESIZE_HANDLE_SIZE,
): boolean => {
  return getTableResizeHandle(tableElement, x, y, handleSize) !== null;
};

/**
 * Get the appropriate cursor for a table resize operation
 */
export const getTableResizeCursor = (
  tableElement: ExcalidrawTableElement,
  x: number,
  y: number,
  handleSize: number = RESIZE_HANDLE_SIZE,
): string | null => {
  const handle = getTableResizeHandle(tableElement, x, y, handleSize);
  return handle ? handle.cursor : null;
};

/**
 * Calculate new table dimensions after a resize operation
 */
export const calculateResizedTableDimensions = (
  tableElement: ExcalidrawTableElement,
  resizeHandle: TableResizeHandle,
  deltaX: number,
  deltaY: number,
  minCellWidth: number = MIN_TABLE_CELL_WIDTH,
  minCellHeight: number = MIN_TABLE_CELL_HEIGHT,
): {
  newColumnWidths: number[];
  newRowHeights: number[];
  newTotalWidth: number;
  newTotalHeight: number;
} => {
  const newColumnWidths = [...tableElement.columnWidths];
  const newRowHeights = [...tableElement.rowHeights];

  if (resizeHandle.type === "column") {
    const columnIndex = resizeHandle.index;
    const currentWidth = newColumnWidths[columnIndex];
    const newWidth = Math.max(minCellWidth, currentWidth + deltaX);
    newColumnWidths[columnIndex] = newWidth;
  } else if (resizeHandle.type === "row") {
    const rowIndex = resizeHandle.index;
    const currentHeight = newRowHeights[rowIndex];
    const newHeight = Math.max(minCellHeight, currentHeight + deltaY);
    newRowHeights[rowIndex] = newHeight;
  }

  const newTotalWidth = newColumnWidths.reduce((sum, width) => sum + width, 0);
  const newTotalHeight = newRowHeights.reduce((sum, height) => sum + height, 0);

  return {
    newColumnWidths,
    newRowHeights,
    newTotalWidth,
    newTotalHeight,
  };
};

/**
 * Check if table resize operation is valid (respects minimum sizes)
 */
export const isValidTableResize = (
  tableElement: ExcalidrawTableElement,
  resizeHandle: TableResizeHandle,
  deltaX: number,
  deltaY: number,
  minCellWidth: number = MIN_TABLE_CELL_WIDTH,
  minCellHeight: number = MIN_TABLE_CELL_HEIGHT,
): boolean => {
  if (resizeHandle.type === "column") {
    const columnIndex = resizeHandle.index;
    const currentWidth = tableElement.columnWidths[columnIndex];
    return currentWidth + deltaX >= minCellWidth;
  } else if (resizeHandle.type === "row") {
    const rowIndex = resizeHandle.index;
    const currentHeight = tableElement.rowHeights[rowIndex];
    return currentHeight + deltaY >= minCellHeight;
  }

  return false;
};
