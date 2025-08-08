import * as pdfjsLib from 'pdfjs-dist';
import type { PDFProcessingResult, DocumentTypeInfo } from '../types/health';

// Set worker source for PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export class PDFProcessor {
  /**
   * Extract text content from a PDF file
   */
  static async extractTextFromPDF(file: File): Promise<PDFProcessingResult> {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;

      let fullText = '';
      let hasTextContent = false;
      const pageCount = pdf.numPages;

      // Extract text from all pages
      for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        
        const pageText = textContent.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .trim();

        if (pageText.length > 0) {
          hasTextContent = true;
          fullText += `\n--- Page ${pageNum} ---\n${pageText}\n`;
        }
      }

      const isTextBased = hasTextContent && fullText.trim().length > 50;
      const requiresOCR = !isTextBased;
      
      let extractionQuality: PDFProcessingResult['extractionQuality'] = 'failed';
      if (fullText.length > 1000) {
        extractionQuality = 'high';
      } else if (fullText.length > 200) {
        extractionQuality = 'medium';
      } else if (fullText.length > 50) {
        extractionQuality = 'low';
      }

      return {
        text: fullText.trim(),
        pageCount,
        isTextBased,
        requiresOCR,
        extractionQuality,
      };
    } catch (error) {
      console.error('PDF processing failed:', error);
      throw new Error(`Failed to process PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate a preview URL for the first page of the PDF
   */
  static async generatePreviewUrl(file: File, pageNumber = 1): Promise<string> {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;

      const page = await pdf.getPage(Math.min(pageNumber, pdf.numPages));
      const viewport = page.getViewport({ scale: 0.5 });

      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      if (!context) {
        throw new Error('Could not get canvas context');
      }

      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({
        canvasContext: context,
        viewport: viewport,
        canvas: canvas,
      }).promise;

      return canvas.toDataURL();
    } catch (error) {
      console.error('Preview generation failed:', error);
      throw new Error(`Failed to generate preview: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Validate if a file is a valid PDF
   */
  static async validatePDF(file: File): Promise<{ valid: boolean; error?: string }> {
    try {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        return { valid: false, error: 'File must have a .pdf extension' };
      }

      const maxSize = 50 * 1024 * 1024; // 50MB limit for PDFs
      if (file.size > maxSize) {
        return { valid: false, error: 'PDF file size must be less than 50MB' };
      }

      if (file.size < 1024) {
        return { valid: false, error: 'File appears to be too small to be a valid PDF' };
      }

      // Try to load the PDF to validate it's not corrupted
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;

      if (pdf.numPages === 0) {
        return { valid: false, error: 'PDF appears to be empty' };
      }

      if (pdf.numPages > 100) {
        return { valid: false, error: 'PDF has too many pages (maximum 100 pages allowed)' };
      }

      return { valid: true };
    } catch (error) {
      return { 
        valid: false, 
        error: `Invalid or corrupted PDF file: ${error instanceof Error ? error.message : 'Unknown error'}` 
      };
    }
  }

  /**
   * Detect document type based on content analysis
   */
  static detectDocumentType(text: string, filename: string): DocumentTypeInfo['label'] {
    const lowerText = text.toLowerCase();
    const lowerFilename = filename.toLowerCase();

    // Lab report indicators
    const labIndicators = [
      'lab result', 'laboratory', 'blood test', 'urine test', 'cbc', 'chemistry panel',
      'lipid panel', 'glucose', 'hemoglobin', 'white blood cell', 'red blood cell',
      'reference range', 'normal range', 'abnormal', 'specimen', 'collected'
    ];

    // Imaging report indicators  
    const imagingIndicators = [
      'radiology', 'x-ray', 'mri', 'ct scan', 'ultrasound', 'mammography',
      'impression:', 'findings:', 'technique:', 'comparison:', 'radiologist'
    ];

    // Clinical notes indicators
    const clinicalIndicators = [
      'chief complaint', 'history of present illness', 'physical examination',
      'assessment and plan', 'diagnosis', 'treatment', 'prescription', 'follow up',
      'vital signs', 'patient presents'
    ];

    // Genetic test indicators
    const geneticIndicators = [
      'genetic', 'mutation', 'variant', 'allele', 'chromosome', 'dna',
      'gene', 'genomic', 'hereditary', 'brca', 'mthfr', 'apoe'
    ];

    // Pathology indicators
    const pathologyIndicators = [
      'pathology', 'biopsy', 'cytology', 'histology', 'specimen examination',
      'microscopic examination', 'malignant', 'benign', 'carcinoma'
    ];

    // Check filename first for quick detection
    if (lowerFilename.includes('lab') || lowerFilename.includes('blood')) {
      return 'lab_report';
    }
    if (lowerFilename.includes('xray') || lowerFilename.includes('mri') || lowerFilename.includes('ct')) {
      return 'imaging';
    }
    if (lowerFilename.includes('genetic') || lowerFilename.includes('dna')) {
      return 'genetic_test';
    }
    if (lowerFilename.includes('pathology') || lowerFilename.includes('biopsy')) {
      return 'pathology';
    }

    // Analyze content
    const labScore = labIndicators.filter(indicator => lowerText.includes(indicator)).length;
    const imagingScore = imagingIndicators.filter(indicator => lowerText.includes(indicator)).length;
    const clinicalScore = clinicalIndicators.filter(indicator => lowerText.includes(indicator)).length;
    const geneticScore = geneticIndicators.filter(indicator => lowerText.includes(indicator)).length;
    const pathologyScore = pathologyIndicators.filter(indicator => lowerText.includes(indicator)).length;

    const maxScore = Math.max(labScore, imagingScore, clinicalScore, geneticScore, pathologyScore);

    if (maxScore === 0) return 'other';
    if (labScore === maxScore) return 'lab_report';
    if (imagingScore === maxScore) return 'imaging';
    if (clinicalScore === maxScore) return 'clinical_notes';
    if (geneticScore === maxScore) return 'genetic_test';
    if (pathologyScore === maxScore) return 'pathology';

    return 'other';
  }
}

/**
 * Document type configurations for UI display
 */
export const DOCUMENT_TYPES: Record<string, DocumentTypeInfo> = {
  lab_report: {
    label: 'Lab Report',
    description: 'Blood tests, chemistry panels, lab results',
    icon: '🧪',
    color: 'text-blue-600'
  },
  imaging: {
    label: 'Imaging Report',
    description: 'X-rays, MRI, CT scans, ultrasound reports',
    icon: '📷',
    color: 'text-purple-600'
  },
  clinical_notes: {
    label: 'Clinical Notes',
    description: 'Doctor visits, examination notes, treatment plans',
    icon: '📋',
    color: 'text-green-600'
  },
  genetic_test: {
    label: 'Genetic Test',
    description: 'Genetic screening, DNA analysis, hereditary reports',
    icon: '🧬',
    color: 'text-red-600'
  },
  pathology: {
    label: 'Pathology Report',
    description: 'Biopsy results, tissue analysis, cytology',
    icon: '🔬',
    color: 'text-orange-600'
  },
  other: {
    label: 'Medical Document',
    description: 'Other medical reports and documents',
    icon: '📄',
    color: 'text-gray-600'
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