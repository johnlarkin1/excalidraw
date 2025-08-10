import React from "react";
import {
  ExcalidrawElement,
  ExcalidrawTableElement,
} from "@excalidraw/element/types";
import { KEYS } from "@excalidraw/common";
import { register } from "./register";
import { getNonDeletedElements, CaptureUpdateAction } from "@excalidraw/element";
import { newElementWith } from "@excalidraw/element";
import { ToolButton } from "../components/ToolButton";
import { isSomeElementSelected } from "../scene";
import { t } from "../i18n";
import { PlusIcon, createIcon } from "../components/icons";

// Custom icons for table row/column operations
const tablerIconProps = {
  width: 20,
  height: 20,
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

// Row insert above icon
const RowInsertAboveIcon = createIcon(
  <g strokeWidth="1.5">
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <rect x={4} y={14} width={16} height={2} rx={1} />
    <rect x={4} y={18} width={16} height={2} rx={1} />
    <line x1={12} y1={4} x2={12} y2={10} />
    <line x1={9} y1={7} x2={15} y2={7} />
  </g>,
  tablerIconProps,
);

// Row insert below icon
const RowInsertBelowIcon = createIcon(
  <g strokeWidth="1.5">
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <rect x={4} y={4} width={16} height={2} rx={1} />
    <rect x={4} y={8} width={16} height={2} rx={1} />
    <line x1={12} y1={14} x2={12} y2={20} />
    <line x1={9} y1={17} x2={15} y2={17} />
  </g>,
  tablerIconProps,
);

// Column insert left icon
const ColumnInsertLeftIcon = createIcon(
  <g strokeWidth="1.5">
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <rect x={14} y={4} width={2} height={16} rx={1} />
    <rect x={18} y={4} width={2} height={16} rx={1} />
    <line x1={4} y1={12} x2={10} y2={12} />
    <line x1={7} y1={9} x2={7} y2={15} />
  </g>,
  tablerIconProps,
);

// Column insert right icon
const ColumnInsertRightIcon = createIcon(
  <g strokeWidth="1.5">
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <rect x={4} y={4} width={2} height={16} rx={1} />
    <rect x={8} y={4} width={2} height={16} rx={1} />
    <line x1={14} y1={12} x2={20} y2={12} />
    <line x1={17} y1={9} x2={17} y2={15} />
  </g>,
  tablerIconProps,
);

// Row delete icon - shows horizontal lines being deleted
const RowDeleteIcon = createIcon(
  <g strokeWidth="1.5">
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    {/* Three horizontal rows */}
    <rect x={3} y={7} width={14} height={2} rx={1} />
    <rect x={3} y={11} width={14} height={2} rx={1} opacity={0.4} />
    <rect x={3} y={15} width={14} height={2} rx={1} />
    {/* X mark over middle row */}
    <line x1={7} y1={9} x2={13} y2={15} stroke="#ef4444" strokeWidth="2" />
    <line x1={13} y1={9} x2={7} y2={15} stroke="#ef4444" strokeWidth="2" />
  </g>,
  tablerIconProps,
);

// Column delete icon - shows vertical lines being deleted
const ColumnDeleteIcon = createIcon(
  <g strokeWidth="1.5">
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    {/* Three vertical columns */}
    <rect x={7} y={3} width={2} height={14} rx={1} />
    <rect x={11} y={3} width={2} height={14} rx={1} opacity={0.4} />
    <rect x={15} y={3} width={2} height={14} rx={1} />
    {/* X mark over middle column */}
    <line x1={9} y1={7} x2={15} y2={13} stroke="#ef4444" strokeWidth="2" />
    <line x1={9} y1={13} x2={15} y2={7} stroke="#ef4444" strokeWidth="2" />
  </g>,
  tablerIconProps,
);

// Helper predicate for table actions
const tableActionsPredicate = (elements: readonly ExcalidrawElement[], appState: any) => {
  const selectedElements = elements.filter(
    (el) => appState.selectedElementIds[el.id]
  );
  return (
    selectedElements.length === 1 &&
    selectedElements[0].type === "table"
  );
};

export const actionInsertRowAbove = register({
  name: "insertRowAbove",
  label: "labels.insertRowAbove",
  icon: null,
  keywords: ["table", "row", "insert", "above"],
  trackEvent: { category: "element" },
  viewMode: false,
  predicate: (elements, appState) => {
    const selectedElements = elements.filter(
      (el) => appState.selectedElementIds[el.id]
    );
    return (
      selectedElements.length === 1 &&
      selectedElements[0].type === "table"
    );
  },
  perform: (elements, appState, _, app) => {
    const selectedElements = elements.filter(
      (el) => appState.selectedElementIds[el.id]
    );
    
    if (selectedElements.length !== 1 || selectedElements[0].type !== "table") {
      return { elements, appState, captureUpdate: CaptureUpdateAction.NEVER };
    }

    const tableElement = selectedElements[0] as ExcalidrawTableElement;
    const insertRow = appState.editingTableCell?.row ?? 0;

    // Create new row with empty cells
    const newRow = Array.from({ length: tableElement.columns }, () => ({
      content: "",
      alignment: "left" as const,
      verticalAlignment: "middle" as const,
      fontFamily: 1,
      fontSize: 16,
      backgroundColor: null,
      textColor: null,
    }));

    // Insert new row
    const newCells = [
      ...tableElement.cells.slice(0, insertRow),
      newRow,
      ...tableElement.cells.slice(insertRow),
    ];

    // Insert new row height
    const newRowHeights = [
      ...tableElement.rowHeights.slice(0, insertRow),
      40, // default row height
      ...tableElement.rowHeights.slice(insertRow),
    ];

    const updatedElement = newElementWith(tableElement, {
      rows: tableElement.rows + 1,
      cells: newCells,
      rowHeights: newRowHeights,
      height: tableElement.height + 40,
    });

    return {
      elements: elements.map((el) =>
        el.id === tableElement.id ? updatedElement : el
      ),
      appState,
      captureUpdate: CaptureUpdateAction.EVENTUALLY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app }) => (
    <ToolButton
      hidden={!tableActionsPredicate(getNonDeletedElements(elements), appState)}
      type="button"
      icon={RowInsertAboveIcon}
      onClick={() => updateData(null)}
      title={t("labels.insertRowAbove")}
      aria-label={t("labels.insertRowAbove")}
      visible={isSomeElementSelected(getNonDeletedElements(elements), appState)}
    />
  ),
});

export const actionInsertRowBelow = register({
  name: "insertRowBelow",
  label: "labels.insertRowBelow",
  icon: null,
  keywords: ["table", "row", "insert", "below"],
  trackEvent: { category: "element" },
  viewMode: false,
  predicate: (elements, appState) => {
    const selectedElements = elements.filter(
      (el) => appState.selectedElementIds[el.id]
    );
    return (
      selectedElements.length === 1 &&
      selectedElements[0].type === "table"
    );
  },
  perform: (elements, appState, _, app) => {
    const selectedElements = elements.filter(
      (el) => appState.selectedElementIds[el.id]
    );
    
    if (selectedElements.length !== 1 || selectedElements[0].type !== "table") {
      return { elements, appState, captureUpdate: CaptureUpdateAction.NEVER };
    }

    const tableElement = selectedElements[0] as ExcalidrawTableElement;
    const insertRow = (appState.editingTableCell?.row ?? 0) + 1;

    // Create new row with empty cells
    const newRow = Array.from({ length: tableElement.columns }, () => ({
      content: "",
      alignment: "left" as const,
      verticalAlignment: "middle" as const,
      fontFamily: 1,
      fontSize: 16,
      backgroundColor: null,
      textColor: null,
    }));

    // Insert new row
    const newCells = [
      ...tableElement.cells.slice(0, insertRow),
      newRow,
      ...tableElement.cells.slice(insertRow),
    ];

    // Insert new row height
    const newRowHeights = [
      ...tableElement.rowHeights.slice(0, insertRow),
      40, // default row height
      ...tableElement.rowHeights.slice(insertRow),
    ];

    const updatedElement = newElementWith(tableElement, {
      rows: tableElement.rows + 1,
      cells: newCells,
      rowHeights: newRowHeights,
      height: tableElement.height + 40,
    });

    return {
      elements: elements.map((el) =>
        el.id === tableElement.id ? updatedElement : el
      ),
      appState,
      captureUpdate: CaptureUpdateAction.EVENTUALLY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app }) => (
    <ToolButton
      hidden={!tableActionsPredicate(getNonDeletedElements(elements), appState)}
      type="button"
      icon={RowInsertBelowIcon}
      onClick={() => updateData(null)}
      title={t("labels.insertRowBelow")}
      aria-label={t("labels.insertRowBelow")}
      visible={isSomeElementSelected(getNonDeletedElements(elements), appState)}
    />
  ),
});

export const actionInsertColumnLeft = register({
  name: "insertColumnLeft",
  label: "labels.insertColumnLeft",
  icon: null,
  keywords: ["table", "column", "insert", "left"],
  trackEvent: { category: "element" },
  viewMode: false,
  predicate: (elements, appState) => {
    const selectedElements = elements.filter(
      (el) => appState.selectedElementIds[el.id]
    );
    return (
      selectedElements.length === 1 &&
      selectedElements[0].type === "table"
    );
  },
  perform: (elements, appState, _, app) => {
    const selectedElements = elements.filter(
      (el) => appState.selectedElementIds[el.id]
    );
    
    if (selectedElements.length !== 1 || selectedElements[0].type !== "table") {
      return { elements, appState, captureUpdate: CaptureUpdateAction.NEVER };
    }

    const tableElement = selectedElements[0] as ExcalidrawTableElement;
    const insertColumn = appState.editingTableCell?.column ?? 0;

    // Insert new column in each row
    const newCells = tableElement.cells.map(row => [
      ...row.slice(0, insertColumn),
      {
        content: "",
        alignment: "left" as const,
        verticalAlignment: "middle" as const,
        fontFamily: 1,
        fontSize: 16,
        backgroundColor: null,
        textColor: null,
      },
      ...row.slice(insertColumn),
    ]);

    // Insert new column width
    const newColumnWidths = [
      ...tableElement.columnWidths.slice(0, insertColumn),
      120, // default column width
      ...tableElement.columnWidths.slice(insertColumn),
    ];

    const updatedElement = newElementWith(tableElement, {
      columns: tableElement.columns + 1,
      cells: newCells,
      columnWidths: newColumnWidths,
      width: tableElement.width + 120,
    });

    return {
      elements: elements.map((el) =>
        el.id === tableElement.id ? updatedElement : el
      ),
      appState,
      captureUpdate: CaptureUpdateAction.EVENTUALLY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app }) => (
    <ToolButton
      hidden={!tableActionsPredicate(getNonDeletedElements(elements), appState)}
      type="button"
      icon={ColumnInsertLeftIcon}
      onClick={() => updateData(null)}
      title={t("labels.insertColumnLeft")}
      aria-label={t("labels.insertColumnLeft")}
      visible={isSomeElementSelected(getNonDeletedElements(elements), appState)}
    />
  ),
});

export const actionInsertColumnRight = register({
  name: "insertColumnRight",
  label: "labels.insertColumnRight",
  icon: null,
  keywords: ["table", "column", "insert", "right"],
  trackEvent: { category: "element" },
  viewMode: false,
  predicate: (elements, appState) => {
    const selectedElements = elements.filter(
      (el) => appState.selectedElementIds[el.id]
    );
    return (
      selectedElements.length === 1 &&
      selectedElements[0].type === "table"
    );
  },
  perform: (elements, appState, _, app) => {
    const selectedElements = elements.filter(
      (el) => appState.selectedElementIds[el.id]
    );
    
    if (selectedElements.length !== 1 || selectedElements[0].type !== "table") {
      return { elements, appState, captureUpdate: CaptureUpdateAction.NEVER };
    }

    const tableElement = selectedElements[0] as ExcalidrawTableElement;
    const insertColumn = (appState.editingTableCell?.column ?? 0) + 1;

    // Insert new column in each row
    const newCells = tableElement.cells.map(row => [
      ...row.slice(0, insertColumn),
      {
        content: "",
        alignment: "left" as const,
        verticalAlignment: "middle" as const,
        fontFamily: 1,
        fontSize: 16,
        backgroundColor: null,
        textColor: null,
      },
      ...row.slice(insertColumn),
    ]);

    // Insert new column width
    const newColumnWidths = [
      ...tableElement.columnWidths.slice(0, insertColumn),
      120, // default column width
      ...tableElement.columnWidths.slice(insertColumn),
    ];

    const updatedElement = newElementWith(tableElement, {
      columns: tableElement.columns + 1,
      cells: newCells,
      columnWidths: newColumnWidths,
      width: tableElement.width + 120,
    });

    return {
      elements: elements.map((el) =>
        el.id === tableElement.id ? updatedElement : el
      ),
      appState,
      captureUpdate: CaptureUpdateAction.EVENTUALLY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app }) => (
    <ToolButton
      hidden={!tableActionsPredicate(getNonDeletedElements(elements), appState)}
      type="button"
      icon={ColumnInsertRightIcon}
      onClick={() => updateData(null)}
      title={t("labels.insertColumnRight")}
      aria-label={t("labels.insertColumnRight")}
      visible={isSomeElementSelected(getNonDeletedElements(elements), appState)}
    />
  ),
});

export const actionDeleteRow = register({
  name: "deleteRow",
  label: "labels.deleteRow",
  icon: null,
  keywords: ["table", "row", "delete", "remove"],
  trackEvent: { category: "element" },
  viewMode: false,
  predicate: (elements, appState) => {
    const selectedElements = elements.filter(
      (el) => appState.selectedElementIds[el.id]
    );
    return (
      selectedElements.length === 1 &&
      selectedElements[0].type === "table" &&
      (selectedElements[0] as ExcalidrawTableElement).rows > 1
    );
  },
  perform: (elements, appState, _, app) => {
    const selectedElements = elements.filter(
      (el) => appState.selectedElementIds[el.id]
    );
    
    if (selectedElements.length !== 1 || selectedElements[0].type !== "table") {
      return { elements, appState, captureUpdate: CaptureUpdateAction.NEVER };
    }

    const tableElement = selectedElements[0] as ExcalidrawTableElement;
    const deleteRow = appState.editingTableCell?.row ?? 0;

    if (tableElement.rows <= 1) {
      return { elements, appState, captureUpdate: CaptureUpdateAction.NEVER };
    }

    // Remove row
    const newCells = [
      ...tableElement.cells.slice(0, deleteRow),
      ...tableElement.cells.slice(deleteRow + 1),
    ];

    // Remove row height
    const deletedRowHeight = tableElement.rowHeights[deleteRow];
    const newRowHeights = [
      ...tableElement.rowHeights.slice(0, deleteRow),
      ...tableElement.rowHeights.slice(deleteRow + 1),
    ];

    const updatedElement = newElementWith(tableElement, {
      rows: tableElement.rows - 1,
      cells: newCells,
      rowHeights: newRowHeights,
      height: tableElement.height - deletedRowHeight,
    });

    return {
      elements: elements.map((el) =>
        el.id === tableElement.id ? updatedElement : el
      ),
      appState: {
        ...appState,
        editingTableCell: null, // Exit editing mode
      },
      captureUpdate: CaptureUpdateAction.EVENTUALLY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app }) => (
    <ToolButton
      hidden={!tableActionsPredicate(getNonDeletedElements(elements), appState)}
      type="button"
      icon={RowDeleteIcon}
      onClick={() => updateData(null)}
      title={t("labels.deleteRow")}
      aria-label={t("labels.deleteRow")}
      visible={isSomeElementSelected(getNonDeletedElements(elements), appState)}
    />
  ),
});

export const actionDeleteColumn = register({
  name: "deleteColumn",
  label: "labels.deleteColumn",
  icon: null,
  keywords: ["table", "column", "delete", "remove"],
  trackEvent: { category: "element" },
  viewMode: false,
  predicate: (elements, appState) => {
    const selectedElements = elements.filter(
      (el) => appState.selectedElementIds[el.id]
    );
    return (
      selectedElements.length === 1 &&
      selectedElements[0].type === "table" &&
      (selectedElements[0] as ExcalidrawTableElement).columns > 1
    );
  },
  perform: (elements, appState, _, app) => {
    const selectedElements = elements.filter(
      (el) => appState.selectedElementIds[el.id]
    );
    
    if (selectedElements.length !== 1 || selectedElements[0].type !== "table") {
      return { elements, appState, captureUpdate: CaptureUpdateAction.NEVER };
    }

    const tableElement = selectedElements[0] as ExcalidrawTableElement;
    const deleteColumn = appState.editingTableCell?.column ?? 0;

    if (tableElement.columns <= 1) {
      return { elements, appState, captureUpdate: CaptureUpdateAction.NEVER };
    }

    // Remove column from each row
    const newCells = tableElement.cells.map(row => [
      ...row.slice(0, deleteColumn),
      ...row.slice(deleteColumn + 1),
    ]);

    // Remove column width
    const deletedColumnWidth = tableElement.columnWidths[deleteColumn];
    const newColumnWidths = [
      ...tableElement.columnWidths.slice(0, deleteColumn),
      ...tableElement.columnWidths.slice(deleteColumn + 1),
    ];

    const updatedElement = newElementWith(tableElement, {
      columns: tableElement.columns - 1,
      cells: newCells,
      columnWidths: newColumnWidths,
      width: tableElement.width - deletedColumnWidth,
    });

    return {
      elements: elements.map((el) =>
        el.id === tableElement.id ? updatedElement : el
      ),
      appState: {
        ...appState,
        editingTableCell: null, // Exit editing mode
      },
      captureUpdate: CaptureUpdateAction.EVENTUALLY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app }) => (
    <ToolButton
      hidden={!tableActionsPredicate(getNonDeletedElements(elements), appState)}
      type="button"
      icon={ColumnDeleteIcon}
      onClick={() => updateData(null)}
      title={t("labels.deleteColumn")}
      aria-label={t("labels.deleteColumn")}
      visible={isSomeElementSelected(getNonDeletedElements(elements), appState)}
    />
  ),
});