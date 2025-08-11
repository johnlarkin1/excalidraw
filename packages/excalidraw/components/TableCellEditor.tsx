import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  KEYS,
  CODES,
  getFontString,
  isWritableElement,
} from "@excalidraw/common";

import { TableCell } from "@excalidraw/element/types";
import { bumpVersion } from "@excalidraw/element";

import type { ExcalidrawTableElement } from "@excalidraw/element/types";

import {
  calculateOptimalFontSize,
  measureText,
  textFitsInDimensions,
} from "../utils/textMeasure";

import type App from "./App";
import type { AppState } from "../types";

type TableCellEditorProps = {
  app: App;
  element: ExcalidrawTableElement;
  row: number;
  column: number;
  onSubmit: (content: string) => void;
  onCancel: () => void;
  autoScale?: boolean;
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
  const [adaptiveFontSize, setAdaptiveFontSize] = useState(
    element.cells[row][column].fontSize,
  );
  const [enableAutoScaling, setEnableAutoScaling] = useState(true);

  // Calculate cell position with enhanced accuracy
  const getCellPosition = useCallback(() => {
    const canvas = app.interactiveCanvas;
    if (!canvas) {
      return { x: 0, y: 0, width: 100, height: 40 };
    }

    const appState = app.state;
    const { zoom, scrollX, scrollY } = appState;

    // Calculate cumulative column width and row height with sub-pixel precision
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

    // Apply zoom and scroll transformations with better precision
    // Round to prevent blurry text rendering due to sub-pixel positioning
    const x = Math.round((cellX + scrollX) * zoom.value);
    const y = Math.round((cellY + scrollY) * zoom.value);
    const width = Math.round(cellWidth * zoom.value);
    const height = Math.round(cellHeight * zoom.value);

    // Account for potential canvas offset
    const canvasRect = canvas.getBoundingClientRect();
    const finalX = x + canvasRect.left;
    const finalY = y + canvasRect.top;

    return {
      x: finalX,
      y: finalY,
      width: Math.max(20, width), // Ensure minimum width for usability
      height: Math.max(16, height), // Ensure minimum height for usability
      cellX, // Local cell position (for calculations)
      cellY, // Local cell position (for calculations)
      cellWidth, // Original cell width
      cellHeight, // Original cell height
    };
  }, [app, element, row, column]);

  // Calculate adaptive font size based on content and cell size
  const calculateAdaptiveFontSize = useCallback(() => {
    if (!enableAutoScaling || !value.trim()) {
      return element.cells[row][column].fontSize;
    }

    const { width, height } = getCellPosition();
    const cell = element.cells[row][column];

    // Calculate available space accounting for zoom
    const availableWidth = width / app.state.zoom.value;
    const availableHeight = height / app.state.zoom.value;

    const optimalSize = calculateOptimalFontSize(
      value,
      availableWidth,
      availableHeight,
      cell.fontFamily,
      8, // min font size
      cell.fontSize, // max font size (original size)
      element.cellPadding,
    );

    return optimalSize;
  }, [
    value,
    enableAutoScaling,
    element,
    row,
    column,
    getCellPosition,
    app.state.zoom.value,
  ]);

  // Update adaptive font size when content or cell size changes
  useEffect(() => {
    const newFontSize = calculateAdaptiveFontSize();
    if (newFontSize !== adaptiveFontSize) {
      setAdaptiveFontSize(newFontSize);
    }
  }, [value, calculateAdaptiveFontSize, adaptiveFontSize]);

  // Position and style the editor with enhanced precision
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    const positionData = getCellPosition();
    const { x, y, width, height } = positionData;
    const cell = element.cells[row][column];
    const fontSize = enableAutoScaling ? adaptiveFontSize : cell.fontSize;

    // Get actual cell dimensions for text fitting calculations
    const actualCellWidth = element.columnWidths[column] || 100;
    const actualCellHeight = element.rowHeights[row] || 40;

    // Use actual cell dimensions for text fitting calculations (not scaled)
    const textFits = textFitsInDimensions(
      value,
      actualCellWidth,
      actualCellHeight,
      {
        fontSize,
        fontFamily: cell.fontFamily,
      },
      element.cellPadding,
    );

    // Enhanced positioning with better edge case handling
    const borderWidth = 2;
    const adjustedPadding = Math.max(
      2,
      element.cellPadding * app.state.zoom.value,
    );

    // Account for border in positioning to prevent clipping
    const finalX = x - borderWidth;
    const finalY = y - borderWidth;
    const finalWidth = width + borderWidth * 2;
    const finalHeight = height + borderWidth * 2;

    textarea.style.position = "fixed"; // Use fixed positioning for better accuracy
    textarea.style.left = `${finalX}px`;
    textarea.style.top = `${finalY}px`;
    textarea.style.width = `${finalWidth}px`;
    textarea.style.height = `${finalHeight}px`;
    textarea.style.padding = `${adjustedPadding}px`;
    textarea.style.font = getFontString({
      fontSize: fontSize * app.state.zoom.value, // Scale font for zoom
      fontFamily: cell.fontFamily,
    });
    textarea.style.textAlign = cell.alignment;
    textarea.style.color = cell.textColor || "#000000";
    textarea.style.backgroundColor =
      cell.backgroundColor || "rgba(255, 255, 255, 0.95)";
    textarea.style.border = textFits
      ? "2px solid #5e9eff"
      : "2px solid #ff9500";
    textarea.style.outline = "none";
    textarea.style.resize = "none";
    textarea.style.boxSizing = "border-box";

    // Handle rotation with improved transform origin
    if (element.angle !== 0) {
      const centerX = finalWidth / 2;
      const centerY = finalHeight / 2;
      textarea.style.transformOrigin = `${centerX}px ${centerY}px`;
      const degree = (180 * element.angle) / Math.PI;
      textarea.style.transform = `rotate(${degree}deg)`;
    } else {
      textarea.style.transform = "none";
      textarea.style.transformOrigin = "top left";
    }

    textarea.style.whiteSpace = "pre-wrap";
    textarea.style.wordWrap = "break-word";
    textarea.style.overflowWrap = "break-word";
    textarea.style.lineHeight = "1.25";

    // Prevent text from getting too small to be readable
    if (fontSize * app.state.zoom.value < 10) {
      textarea.style.minHeight = "20px";
    }

    // Focus and select all text on initial mount
    if (!textarea.dataset.initialized) {
      textarea.focus();
      textarea.select();
      textarea.dataset.initialized = "true";
    }
  }, [
    app.state,
    element,
    row,
    column,
    getCellPosition,
    adaptiveFontSize,
    enableAutoScaling,
    value,
  ]);

  // Handle keyboard events
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      // Toggle auto-scaling with Ctrl/Cmd + Alt + S
      if (event.key === "s" && event[KEYS.CTRL_OR_CMD] && event.altKey) {
        event.preventDefault();
        event.stopPropagation();
        setEnableAutoScaling(!enableAutoScaling);
        return;
      }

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
      if (
        event.key === KEYS.ENTER &&
        !event.shiftKey &&
        !event[KEYS.CTRL_OR_CMD]
      ) {
        event.preventDefault();
        onSubmit(value);
        return;
      }

      // Insert line break on Shift+Enter or Ctrl/Cmd+Enter
      if (
        event.key === KEYS.ENTER &&
        (event.shiftKey || event[KEYS.CTRL_OR_CMD])
      ) {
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
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)
      ) {
        event.stopPropagation();
        return;
      }

      // Stop propagation for all other keys to prevent app shortcuts
      event.stopPropagation();
    },
    [value, element, row, column, onSubmit, onCancel, app, enableAutoScaling],
  );

  // Handle outside clicks
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        textareaRef.current &&
        !textareaRef.current.contains(event.target as Node)
      ) {
        onSubmit(value);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [value, onSubmit]);

  return (
    <>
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
          overflowWrap: "break-word",
          whiteSpace: "pre-wrap",
          lineHeight: 1.25,
        }}
        title={
          enableAutoScaling
            ? "Auto-scaling enabled (Ctrl/Cmd+Alt+S to toggle)"
            : "Fixed font size (Ctrl/Cmd+Alt+S to toggle)"
        }
        placeholder="Type here..."
      />
      {/* Show scaling indicator for very small text */}
      {enableAutoScaling &&
        adaptiveFontSize < element.cells[row][column].fontSize && (
          <div
            style={{
              position: "fixed",
              left: getCellPosition().x - 22,
              top: getCellPosition().y - 18,
              fontSize: "10px",
              color: "#666",
              backgroundColor: "rgba(255, 255, 255, 0.95)",
              padding: "2px 4px",
              borderRadius: "3px",
              pointerEvents: "none",
              zIndex: 1000,
              border: "1px solid #ddd",
              fontFamily: "system-ui, -apple-system, sans-serif",
            }}
          >
            {Math.round(adaptiveFontSize)}px
          </div>
        )}
    </>
  );
};
