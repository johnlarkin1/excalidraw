import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  KEYS,
  CODES,
  getFontString,
  isWritableElement,
} from "@excalidraw/common";
import {
  ExcalidrawTableElement,
  TableCell,
} from "@excalidraw/element/types";
import { bumpVersion } from "@excalidraw/element";
import type App from "./App";
import type { AppState } from "../types";

type TableCellEditorProps = {
  app: App;
  element: ExcalidrawTableElement;
  row: number;
  column: number;
  onSubmit: (content: string) => void;
  onCancel: () => void;
};

const getTransform = (
  width: number,
  height: number,
  angle: number,
  appState: AppState,
) => {
  const { zoom } = appState;
  const degree = (180 * angle) / Math.PI;
  const translateX = (width * (zoom.value - 1)) / 2;
  const translateY = (height * (zoom.value - 1)) / 2;
  return `translate(${translateX}px, ${translateY}px) scale(${zoom.value}) rotate(${degree}deg)`;
};

export const TableCellEditor: React.FC<TableCellEditorProps> = ({
  app,
  element,
  row,
  column,
  onSubmit,
  onCancel,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState(element.cells[row][column].content);

  // Calculate cell position
  const getCellPosition = useCallback(() => {
    const canvas = app.interactiveCanvas;
    if (!canvas) return { x: 0, y: 0, width: 100, height: 40 };

    const appState = app.state;
    const { zoom, scrollX, scrollY } = appState;

    // Calculate cumulative column width and row height
    let cellX = element.x;
    let cellY = element.y;
    
    for (let c = 0; c < column; c++) {
      cellX += element.columnWidths[c];
    }
    
    for (let r = 0; r < row; r++) {
      cellY += element.rowHeights[r];
    }

    const cellWidth = element.columnWidths[column];
    const cellHeight = element.rowHeights[row];

    // Apply zoom and scroll transformations
    const x = (cellX + scrollX) * zoom.value;
    const y = (cellY + scrollY) * zoom.value;
    const width = cellWidth * zoom.value;
    const height = cellHeight * zoom.value;

    return { x, y, width, height };
  }, [app, element, row, column]);

  // Position the editor
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const { x, y, width, height } = getCellPosition();
    const cell = element.cells[row][column];

    textarea.style.position = "absolute";
    textarea.style.left = `${x}px`;
    textarea.style.top = `${y}px`;
    textarea.style.width = `${width}px`;
    textarea.style.height = `${height}px`;
    textarea.style.padding = `${element.cellPadding}px`;
    textarea.style.font = getFontString({
      fontSize: cell.fontSize,
      fontFamily: cell.fontFamily,
    });
    textarea.style.textAlign = cell.alignment;
    textarea.style.color = cell.textColor || "#000000";
    textarea.style.backgroundColor = cell.backgroundColor || "transparent";
    textarea.style.border = "2px solid #5e9eff";
    textarea.style.outline = "none";
    textarea.style.resize = "none";
    textarea.style.transformOrigin = "top left";
    textarea.style.transform = getTransform(width, height, element.angle, app.state);

    // Focus and select all text
    textarea.focus();
    textarea.select();
  }, [app.state, element, row, column, getCellPosition]);

  // Handle keyboard events
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      // Tab navigation between cells
      if (event.key === KEYS.TAB) {
        event.preventDefault();
        event.stopPropagation();
        
        const totalCells = element.rows * element.columns;
        const currentIndex = row * element.columns + column;
        
        if (event.shiftKey) {
          // Move to previous cell
          const prevIndex = (currentIndex - 1 + totalCells) % totalCells;
          const prevRow = Math.floor(prevIndex / element.columns);
          const prevCol = prevIndex % element.columns;
          
          onSubmit(value);
          app.setState({
            editingTableCell: {
              elementId: element.id,
              row: prevRow,
              column: prevCol,
            },
          });
        } else {
          // Move to next cell
          const nextIndex = (currentIndex + 1) % totalCells;
          const nextRow = Math.floor(nextIndex / element.columns);
          const nextCol = nextIndex % element.columns;
          
          onSubmit(value);
          app.setState({
            editingTableCell: {
              elementId: element.id,
              row: nextRow,
              column: nextCol,
            },
          });
        }
        return;
      }

      // Submit on Enter (without modifier)
      if (event.key === KEYS.ENTER && !event.shiftKey && !event[KEYS.CTRL_OR_CMD]) {
        event.preventDefault();
        onSubmit(value);
        return;
      }

      // Insert line break on Shift+Enter or Ctrl/Cmd+Enter
      if (event.key === KEYS.ENTER && (event.shiftKey || event[KEYS.CTRL_OR_CMD])) {
        // Allow default behavior (inserting newline)
        return;
      }

      // Cancel on Escape
      if (event.key === KEYS.ESCAPE) {
        event.preventDefault();
        onCancel();
        return;
      }

      // Allow arrow key navigation within text
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.stopPropagation();
        return;
      }

      // Stop propagation for all other keys to prevent app shortcuts
      event.stopPropagation();
    },
    [value, element, row, column, onSubmit, onCancel, app]
  );

  // Handle outside clicks
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (textareaRef.current && !textareaRef.current.contains(event.target as Node)) {
        onSubmit(value);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [value, onSubmit]);

  return (
    <textarea
      ref={textareaRef}
      className="excalidraw-table-cell-editor"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={handleKeyDown}
      style={{
        position: "absolute",
        zIndex: 4,
        boxSizing: "border-box",
        overflow: "hidden",
        wordWrap: "break-word",
        lineHeight: 1.4,
      }}
    />
  );
};