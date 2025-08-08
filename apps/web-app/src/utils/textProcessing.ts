import type { CSVProcessingResult, TXTProcessingResult, DocumentTypeInfo } from '../types/health';

export class TextProcessor {
  /**
   * Process CSV file content
   */
  static async processCSV(file: File): Promise<CSVProcessingResult> {
    try {
      const text = await file.text();
      
      // Detect delimiter (common ones: comma, semicolon, tab, pipe)
      const delimiter = this.detectCSVDelimiter(text);
      
      // Split into lines and process
      const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
      const rowCount = lines.length;
      
      // Extract headers (first row)
      const headers = rowCount > 0 ? lines[0].split(delimiter).map(h => h.trim()) : [];
      const columnCount = headers.length;
      
      let extractionQuality: CSVProcessingResult['extractionQuality'] = 'failed';
      if (rowCount > 100 && columnCount > 5) {
        extractionQuality = 'high';
      } else if (rowCount > 10 && columnCount > 2) {
        extractionQuality = 'medium';
      } else if (rowCount > 1) {
        extractionQuality = 'low';
      }

      return {
        text: text.trim(),
        rowCount,
        columnCount,
        headers,
        delimiter,
        extractionQuality,
      };
    } catch (error) {
      console.error('CSV processing failed:', error);
      throw new Error(`Failed to process CSV: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Process TXT file content
   */
  static async processTXT(file: File): Promise<TXTProcessingResult> {
    try {
      const text = await file.text();
      
      // Count lines
      const lines = text.split(/\r?\n/);
      const lineCount = lines.length;
      
      // Detect encoding (simplified)
      const encoding = this.detectTextEncoding(text);
      
      let extractionQuality: TXTProcessingResult['extractionQuality'] = 'failed';
      if (text.length > 5000) {
        extractionQuality = 'high';
      } else if (text.length > 1000) {
        extractionQuality = 'medium';
      } else if (text.length > 100) {
        extractionQuality = 'low';
      }

      return {
        text: text.trim(),
        lineCount,
        encoding,
        extractionQuality,
      };
    } catch (error) {
      console.error('TXT processing failed:', error);
      throw new Error(`Failed to process TXT: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Detect CSV delimiter by testing common delimiters
   */
  private static detectCSVDelimiter(text: string): string {
    const delimiters = [',', ';', '\t', '|'];
    const sample = text.split('\n').slice(0, 5).join('\n'); // Use first 5 lines
    
    let maxCount = 0;
    let bestDelimiter = ',';
    
    for (const delimiter of delimiters) {
      const count = (sample.match(new RegExp(`\\${delimiter}`, 'g')) || []).length;
      if (count > maxCount) {
        maxCount = count;
        bestDelimiter = delimiter;
      }
    }
    
    return bestDelimiter;
  }

  /**
   * Simple text encoding detection
   */
  private static detectTextEncoding(text: string): string {
    // Simple heuristic - in a real app you might use a proper encoding detection library
    try {
      // Check if it's valid UTF-8
      new TextEncoder().encode(text);
      return 'UTF-8';
    } catch {
      return 'Unknown';
    }
  }

  /**
   * Validate if a file is a valid text file
   */
  static async validateTextFile(file: File): Promise<{ valid: boolean; error?: string; fileType?: 'csv' | 'txt' }> {
    try {
      const fileName = file.name.toLowerCase();
      let fileType: 'csv' | 'txt';
      
      if (fileName.endsWith('.csv')) {
        fileType = 'csv';
      } else if (fileName.endsWith('.txt')) {
        fileType = 'txt';
      } else {
        return { valid: false, error: 'File must have a .csv or .txt extension' };
      }

      const maxSize = 10 * 1024 * 1024; // 10MB limit for text files
      if (file.size > maxSize) {
        return { valid: false, error: 'Text file size must be less than 10MB' };
      }

      if (file.size < 1) {
        return { valid: false, error: 'File appears to be empty' };
      }

      // Try to read a sample to validate it's readable text
      const sample = await file.slice(0, 1024).text();
      if (sample.length === 0) {
        return { valid: false, error: 'File appears to be empty or unreadable' };
      }

      // Basic check for binary content (look for null bytes)
      if (sample.includes('\0')) {
        return { valid: false, error: 'File appears to contain binary data, not text' };
      }

      return { valid: true, fileType };
    } catch (error) {
      return { 
        valid: false, 
        error: `Invalid text file: ${error instanceof Error ? error.message : 'Unknown error'}` 
      };
    }
  }

  /**
   * Detect document type based on content analysis for text files
   */
  static detectDocumentType(text: string, filename: string, fileType: 'csv' | 'txt'): DocumentTypeInfo['label'] {
    const lowerText = text.toLowerCase();
    const lowerFilename = filename.toLowerCase();

    // CSV-specific detection
    if (fileType === 'csv') {
      // Check filename first
      if (lowerFilename.includes('lab') || lowerFilename.includes('blood') || lowerFilename.includes('test')) {
        return 'lab_report';
      }
      if (lowerFilename.includes('genetic') || lowerFilename.includes('dna') || lowerFilename.includes('variant')) {
        return 'genetic_test';
      }
      if (lowerFilename.includes('patient') || lowerFilename.includes('clinical')) {
        return 'clinical_notes';
      }
      
      // Default for CSV files is usually datasets
      return 'dataset';
    }

    // TXT-specific detection
    if (fileType === 'txt') {
      // Check filename patterns
      if (lowerFilename.includes('note') || lowerFilename.includes('clinical') || lowerFilename.includes('visit')) {
        return 'clinical_notes';
      }
      if (lowerFilename.includes('lab') || lowerFilename.includes('result')) {
        return 'lab_report';
      }
      if (lowerFilename.includes('report') || lowerFilename.includes('imaging')) {
        return 'imaging';
      }
      
      // Content analysis for text files
      const clinicalIndicators = [
        'patient', 'diagnosis', 'treatment', 'symptoms', 'medical history',
        'chief complaint', 'physical examination', 'assessment', 'plan'
      ];
      
      const labIndicators = [
        'test result', 'laboratory', 'blood', 'urine', 'specimen',
        'reference range', 'normal', 'abnormal', 'high', 'low'
      ];
      
      const clinicalScore = clinicalIndicators.filter(indicator => lowerText.includes(indicator)).length;
      const labScore = labIndicators.filter(indicator => lowerText.includes(indicator)).length;
      
      if (clinicalScore > labScore && clinicalScore > 0) {
        return 'clinical_notes';
      }
      if (labScore > 0) {
        return 'lab_report';
      }
      
      // Default for text files
      return 'notes';
    }

    return 'other';
  }
}

/**
 * Updated document type configurations for UI display
 */
export const DOCUMENT_TYPES: Record<string, DocumentTypeInfo> = {
  lab_report: {
    label: 'Lab Report',
    description: 'Blood tests, chemistry panels, lab results',
    icon: '🧪',
    color: 'text-blue-600',
    fileTypes: ['pdf', 'csv', 'txt']
  },
  imaging: {
    label: 'Imaging Report',
    description: 'X-rays, MRI, CT scans, ultrasound reports',
    icon: '📷',
    color: 'text-purple-600',
    fileTypes: ['pdf', 'txt']
  },
  clinical_notes: {
    label: 'Clinical Notes',
    description: 'Doctor visits, examination notes, treatment plans',
    icon: '📋',
    color: 'text-green-600',
    fileTypes: ['pdf', 'txt']
  },
  genetic_test: {
    label: 'Genetic Test',
    description: 'Genetic screening, DNA analysis, hereditary reports',
    icon: '🧬',
    color: 'text-red-600',
    fileTypes: ['pdf', 'csv', 'txt']
  },
  pathology: {
    label: 'Pathology Report',
    description: 'Biopsy results, tissue analysis, cytology',
    icon: '🔬',
    color: 'text-orange-600',
    fileTypes: ['pdf', 'txt']
  },
  dataset: {
    label: 'Medical Dataset',
    description: 'Structured medical data, research datasets',
    icon: '📊',
    color: 'text-indigo-600',
    fileTypes: ['csv']
  },
  notes: {
    label: 'Medical Notes',
    description: 'General medical notes and documentation',
    icon: '📝',
    color: 'text-teal-600',
    fileTypes: ['txt']
  },
  other: {
    label: 'Medical Document',
    description: 'Other medical reports and documents',
    icon: '📄',
    color: 'text-gray-600',
    fileTypes: ['pdf', 'csv', 'txt']
  }
};

/**
 * Format file size for display
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};