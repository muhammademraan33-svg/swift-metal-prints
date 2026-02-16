import { supabase, IMAGE_BUCKET } from './supabase';

export interface UploadResult {
  success: boolean;
  url: string | null;
  error: string | null;
}

/**
 * Upload image to Supabase storage
 * @param file - File object or data URL string
 * @param folder - Optional folder path in storage
 * @returns Upload result with URL or error
 */
export async function uploadImage(
  file: File | string,
  folder: string = 'uploads'
): Promise<UploadResult> {
  try {
    // Convert data URL to File if needed
    let fileObj: File;
    let filename: string;

    if (typeof file === 'string') {
      // It's a data URL
      const arr = file.split(',');
      const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      filename = `image_${Date.now()}.${mime.split('/')[1]}`;
      fileObj = new File([u8arr], filename, { type: mime });
    } else {
      fileObj = file;
      filename = file.name || `image_${Date.now()}.${fileObj.type.split('/')[1]}`;
    }

    // Generate unique filename with timestamp
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 9);
    const fileExtension = filename.split('.').pop() || 'jpg';
    const uniqueFilename = `${timestamp}_${randomStr}.${fileExtension}`;
    const filePath = `${folder}/${uniqueFilename}`;

    // Upload to Supabase storage
    const { data, error } = await supabase.storage
      .from(IMAGE_BUCKET)
      .upload(filePath, fileObj, {
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      console.error('Upload error:', error);
      return {
        success: false,
        url: null,
        error: error.message || 'Failed to upload image',
      };
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(IMAGE_BUCKET)
      .getPublicUrl(filePath);

    return {
      success: true,
      url: urlData.publicUrl,
      error: null,
    };
  } catch (error) {
    console.error('Upload exception:', error);
    return {
      success: false,
      url: null,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Delete image from Supabase storage
 */
export async function deleteImage(filePath: string): Promise<boolean> {
  try {
    const { error } = await supabase.storage
      .from(IMAGE_BUCKET)
      .remove([filePath]);

    if (error) {
      console.error('Delete error:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Delete exception:', error);
    return false;
  }
}
