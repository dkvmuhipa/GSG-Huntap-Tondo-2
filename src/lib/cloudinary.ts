/**
 * Compresses an image file on the client-side using the HTML5 Canvas API.
 * Keeps non-image files intact, and preserves original file if compression does not reduce size.
 * Targets maximum width/height of 1600px with 82% quality to stay under 4.5MB (Vercel payload limit).
 */
export async function compressImage(file: File, maxWidth = 1600, maxHeight = 1600, quality = 0.82): Promise<File> {
  // Only compress images
  if (!file.type.startsWith('image/')) {
    return file;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Apply max dimensions preserving aspect ratio
        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file); // fallback if context fails
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Convert to highly-compressed JPEG (highly optimized for photos/receipts)
        // Except if it's png and we specifically want to preserve transparency, but for receipts, jpeg is ideal.
        const isPng = file.type === 'image/png';
        const outputType = isPng ? 'image/png' : 'image/jpeg';
        const fileExtension = isPng ? '.png' : '.jpg';
        
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, "") + fileExtension, {
                type: outputType,
                lastModified: Date.now(),
              });
              
              // Only use compressed file if it actually reduces size
              if (compressedFile.size < file.size) {
                resolve(compressedFile);
              } else {
                resolve(file);
              }
            } else {
              resolve(file); // fallback
            }
          },
          outputType,
          quality
        );
      };
      img.onerror = () => resolve(file);
    };
    reader.onerror = () => resolve(file);
  });
}

/**
 * Uploads a file to the backend API, which proxys it to Cloudinary.
 * @param file The file object to upload
 */
export async function uploadToCloudinary(file: File): Promise<{ url: string; public_id: string }> {
  // Compress the file if it's an image before sending to prevent payload limit
  let processedFile = file;
  if (file.type.startsWith('image/')) {
    try {
      processedFile = await compressImage(file);
    } catch (err) {
      console.warn('[Upload] Image compression failed, uploading original', err);
    }
  }

  // Optional development fallback when /api/upload is unavailable
  const uploadDirect = async () => {
    const cloudName = ((import.meta as any).env?.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
    const uploadPreset = ((import.meta as any).env?.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();
    if (!cloudName || !uploadPreset) {
      throw new Error('Layanan unggah file tidak tersedia. Silakan coba beberapa saat lagi atau hubungi pengurus.');
    }
    const directFormData = new FormData();
    directFormData.append('file', processedFile);
    directFormData.append('upload_preset', uploadPreset);
    directFormData.append('folder', 'gedung_serbaguna_huntap_tondo/bukti_transfer');

    const directRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: directFormData
    });
    if (!directRes.ok) {
      const err = await directRes.json().catch(() => ({}));
      throw new Error(err.error?.message || 'Gagal mengunggah gambar ke Cloudinary.');
    }
    const directData = await directRes.json();
    return { url: directData.secure_url, public_id: directData.public_id };
  };

  try {
    const formData = new FormData();
    formData.append('file', processedFile);

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const payload = await response.json();
      if (response.ok) {
        return payload;
      }
      throw new Error(payload?.error || 'Gagal mengunggah file.');
    }
    // If /api/upload returns 404/HTML (e.g. running vite dev server), fallback to direct upload
    return await uploadDirect();
  } catch (err: any) {
    if (err instanceof Error && err.message && !/fetch|network|failed to fetch/i.test(err.message)) {
      throw err;
    }
    console.warn('[Upload] /api/upload failed, falling back to direct Cloudinary upload:', err);
    return await uploadDirect();
  }
}

/**
 * Loads any image URL (remote or local/data URL) and converts it to a transparent PNG Base64 data URL.
 * This guarantees jsPDF renders it with perfect transparency and avoids CORS or black background issues.
 */
export function getTransparentPNG(url: string | null | undefined): Promise<string> {
  return new Promise((resolve) => {
    if (!url) {
      resolve('');
      return;
    }
    // If it's already a transparent base64 PNG, return it directly
    if (url.startsWith('data:image/png;base64,')) {
      resolve(url);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }
        // Ensure background is fully transparent
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        resolve(dataUrl);
      } catch (err) {
        console.error('[imageUtils] Failed to convert image to transparent PNG:', err);
        resolve(url); // Fallback to raw URL
      }
    };
    img.onerror = (err) => {
      console.error('[imageUtils] Failed to load image:', url, err);
      resolve(url); // Fallback to raw URL
    };
    img.src = url;
  });
}

