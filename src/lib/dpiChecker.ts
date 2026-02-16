import exifr from 'exifr';

export interface DPIResult {
  isValid: boolean;
  dpi: number | null;
  width: number;
  height: number;
  message: string;
}

const REQUIRED_DPI = 300;

/**
 * Validates image DPI and dimensions
 * @param file - The image file to check
 * @returns Promise with DPI validation result
 */
export async function checkImageDPI(file: File): Promise<DPIResult> {
  try {
    // Read EXIF data to get DPI information
    const exifData = await exifr.parse(file, {
      ifd0: true,
      exif: true,
      gps: false,
      translateKeys: false,
    });

    // Get image dimensions from file
    const dimensions = await getImageDimensions(file);
    const width = dimensions.width;
    const height = dimensions.height;

    // Try to get DPI from EXIF data
    let dpi: number | null = null;
    
    // Check various EXIF fields for DPI
    if (exifData?.XResolution) {
      dpi = exifData.XResolution;
    } else if (exifData?.ResolutionUnit && exifData?.XResolution) {
      // Some images store resolution differently
      dpi = exifData.XResolution;
    } else if (exifData?.ExifIFD?.PixelXDimension && exifData?.ExifIFD?.PixelYDimension) {
      // Fallback: calculate from pixel dimensions if we know print size
      // This is less accurate but better than nothing
      dpi = null; // Can't calculate without print size
    }

    // If DPI is not in EXIF, we can't verify it
    // In this case, we'll check if the image dimensions are large enough
    // A rough estimate: for a 8x10 print at 300 DPI, we need at least 2400x3000 pixels
    const minPixelsFor8x10 = 2400 * 3000; // 7.2MP
    const imagePixels = width * height;
    
    if (dpi === null) {
      // No DPI in EXIF - warn user but allow if dimensions are large enough
      const isValid = imagePixels >= minPixelsFor8x10;
      return {
        isValid,
        dpi: null,
        width,
        height,
        message: isValid
          ? `DPI information not found in image metadata. Image dimensions (${width}×${height}px) appear sufficient for high-quality printing.`
          : `DPI information not found in image metadata. Image dimensions (${width}×${height}px) may be too small for high-quality printing. Recommended: at least 2400×3000 pixels for 8×10 prints.`,
      };
    }

    // DPI found in EXIF
    const isValid = dpi >= REQUIRED_DPI;
    return {
      isValid,
      dpi,
      width,
      height,
      message: isValid
        ? `Image DPI: ${dpi.toFixed(0)} (✓ Meets 300 DPI requirement)`
        : `Image DPI: ${dpi.toFixed(0)} (⚠ Below 300 DPI requirement. Image may appear blurry when printed.)`,
    };
  } catch (error) {
    console.error('Error checking DPI:', error);
    // Fallback: get dimensions and provide warning
    const dimensions = await getImageDimensions(file);
    return {
      isValid: false,
      dpi: null,
      width: dimensions.width,
      height: dimensions.height,
      message: `Unable to verify DPI. Image dimensions: ${dimensions.width}×${dimensions.height}px. Please ensure your image is at least 300 DPI for best quality.`,
    };
  }
}

/**
 * Get image dimensions from file
 */
function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.width, height: img.height });
    };
    
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    
    img.src = url;
  });
}

/**
 * Convert data URL to File object for DPI checking
 */
export function dataURLtoFile(dataUrl: string, filename: string): File {
  const arr = dataUrl.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], filename, { type: mime });
}
