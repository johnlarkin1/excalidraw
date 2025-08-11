import { getFontString } from "@excalidraw/common";
import type { FontFamilyValues } from "@excalidraw/element/types";

// Canvas for text measurement (reused to avoid creating many canvases)
let measurementCanvas: HTMLCanvasElement | null = null;
let measurementContext: CanvasRenderingContext2D | null = null;

const getMeasurementContext = (): CanvasRenderingContext2D => {
  if (!measurementCanvas || !measurementContext) {
    measurementCanvas = document.createElement("canvas");
    measurementContext = measurementCanvas.getContext("2d")!;
  }
  return measurementContext;
};

export interface TextMetrics {
  width: number;
  height: number;
  lines: string[];
  fontSize: number;
  lineHeight: number;
}

export interface MeasureTextOptions {
  fontSize: number;
  fontFamily: FontFamilyValues;
  lineHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  padding?: number;
}

/**
 * Measure text dimensions with given font settings
 */
export const measureText = (
  text: string,
  options: MeasureTextOptions
): TextMetrics => {
  const context = getMeasurementContext();
  const lineHeight = options.lineHeight ?? 1.25;
  const actualLineHeight = options.fontSize * lineHeight;
  
  context.font = getFontString({
    fontSize: options.fontSize,
    fontFamily: options.fontFamily,
  });

  // Split text into lines
  let lines = text.split("\n");
  
  // If maxWidth is specified, wrap lines that are too long
  if (options.maxWidth) {
    const wrappedLines: string[] = [];
    
    for (const line of lines) {
      const lineWidth = context.measureText(line).width;
      
      if (lineWidth <= options.maxWidth) {
        wrappedLines.push(line);
      } else {
        // Break line into smaller chunks
        const words = line.split(" ");
        let currentLine = "";
        
        for (const word of words) {
          const testLine = currentLine ? `${currentLine} ${word}` : word;
          const testWidth = context.measureText(testLine).width;
          
          if (testWidth <= options.maxWidth) {
            currentLine = testLine;
          } else {
            if (currentLine) {
              wrappedLines.push(currentLine);
              currentLine = word;
            } else {
              // Single word is too long, break it character by character
              let charLine = "";
              for (const char of word) {
                const testCharLine = charLine + char;
                if (context.measureText(testCharLine).width <= options.maxWidth) {
                  charLine = testCharLine;
                } else {
                  if (charLine) {
                    wrappedLines.push(charLine);
                  }
                  charLine = char;
                }
              }
              if (charLine) {
                currentLine = charLine;
              }
            }
          }
        }
        
        if (currentLine) {
          wrappedLines.push(currentLine);
        }
      }
    }
    
    lines = wrappedLines;
  }

  // Calculate total dimensions
  let maxWidth = 0;
  for (const line of lines) {
    const lineWidth = context.measureText(line).width;
    maxWidth = Math.max(maxWidth, lineWidth);
  }
  
  const totalHeight = lines.length * actualLineHeight;

  return {
    width: maxWidth,
    height: totalHeight,
    lines,
    fontSize: options.fontSize,
    lineHeight: actualLineHeight,
  };
};

/**
 * Calculate optimal font size to fit text within given dimensions
 */
export const calculateOptimalFontSize = (
  text: string,
  maxWidth: number,
  maxHeight: number,
  fontFamily: FontFamilyValues,
  minFontSize = 8,
  maxFontSize = 24,
  padding = 4
): number => {
  if (!text.trim()) {
    return maxFontSize; // Return max size for empty text
  }
  
  const availableWidth = maxWidth - (padding * 2);
  const availableHeight = maxHeight - (padding * 2);
  
  // Binary search for optimal font size
  let low = minFontSize;
  let high = maxFontSize;
  let bestSize = minFontSize;
  
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const metrics = measureText(text, {
      fontSize: mid,
      fontFamily,
      maxWidth: availableWidth,
    });
    
    if (metrics.width <= availableWidth && metrics.height <= availableHeight) {
      bestSize = mid;
      low = mid + 1; // Try larger font size
    } else {
      high = mid - 1; // Font size too large, try smaller
    }
  }
  
  return bestSize;
};

/**
 * Check if text fits within given dimensions with current font settings
 */
export const textFitsInDimensions = (
  text: string,
  width: number,
  height: number,
  options: MeasureTextOptions,
  padding = 4
): boolean => {
  const availableWidth = width - (padding * 2);
  const availableHeight = height - (padding * 2);
  
  const metrics = measureText(text, {
    ...options,
    maxWidth: availableWidth,
  });
  
  return metrics.width <= availableWidth && metrics.height <= availableHeight;
};

/**
 * Get line break positions for text within given width
 */
export const getLineBreaks = (
  text: string,
  maxWidth: number,
  fontSize: number,
  fontFamily: FontFamilyValues
): string[] => {
  const metrics = measureText(text, {
    fontSize,
    fontFamily,
    maxWidth,
  });
  
  return metrics.lines;
};

/**
 * Estimate text width without canvas (faster but less accurate)
 */
export const estimateTextWidth = (
  text: string,
  fontSize: number
): number => {
  // Rough approximation: average character width is about 0.6 * fontSize
  return text.length * fontSize * 0.6;
};

/**
 * Calculate minimum cell dimensions needed for text
 */
export const calculateMinimumCellDimensions = (
  text: string,
  fontSize: number,
  fontFamily: FontFamilyValues,
  padding = 8
): { minWidth: number; minHeight: number } => {
  const metrics = measureText(text, {
    fontSize,
    fontFamily,
  });
  
  return {
    minWidth: metrics.width + (padding * 2),
    minHeight: metrics.height + (padding * 2),
  };
};