import { useState, useCallback } from 'react';
import apiClient from '../util/ApiClients';

export const MAX_IMAGE_SIZE_MB = 5;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export const isCloudinaryUrl = (url) =>
    typeof url === 'string' && url.startsWith('https://res.cloudinary.com/');

export const validateImageFile = (file) => {
    if (!ALLOWED_TYPES.includes(file.type)) return `${file.name}: only JPG, PNG, WEBP or GIF images are allowed`;
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) return `${file.name}: image must be smaller than ${MAX_IMAGE_SIZE_MB}MB`;
    return null;
};

// Upload one file straight to Cloudinary using a signature from our server.
const uploadToCloudinary = (file, sig, onProgress) => new Promise((resolve, reject) => {
    const body = new FormData();
    body.append('file', file);
    body.append('api_key', sig.apiKey);
    body.append('timestamp', sig.timestamp);
    body.append('signature', sig.signature);
    body.append('folder', sig.folder);
    body.append('allowed_formats', sig.allowed_formats);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded); };
    xhr.onload = () => {
        let data = {};
        try { data = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) resolve(data.secure_url);
        else reject(new Error(data?.error?.message || `Image upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error('Image upload failed: network error'));
    xhr.send(body);
});

/**
 * Uploads admin images to Cloudinary and returns their public URLs.
 * Only a logged-in admin can get an upload signature from the server.
 * Only the URL is stored in the database (productImage.imageUrl).
 */
const useImageStorage = () => {
    const [isUploading, setIsUploading] = useState(false);
    const [progress, setProgress] = useState(0);

    const uploadImages = useCallback(async (files, folder = 'products') => {
        if (!files.length) return [];

        setIsUploading(true);
        setProgress(0);

        const loaded = files.map(() => 0);
        const grandTotal = files.reduce((sum, f) => sum + f.size, 0) || 1;
        const uploaded = [];

        try {
            await Promise.all(files.map(async (file, index) => {
                const { data: sig } = await apiClient.post('api/uploads/signature', { folder });
                const url = await uploadToCloudinary(file, sig, (bytes) => {
                    loaded[index] = bytes;
                    setProgress(Math.round((loaded.reduce((a, b) => a + b, 0) / grandTotal) * 100));
                });
                uploaded[index] = url;
            }));
            return uploaded;
        } catch (err) {
            // Some files may have uploaded before another failed: clean them up.
            const done = uploaded.filter(Boolean);
            if (done.length) apiClient.post('api/uploads/delete', { urls: done }).catch(() => {});
            throw err;
        } finally {
            setIsUploading(false);
        }
    }, []);

    // Best effort: a failed delete only leaves an orphan file in storage.
    const deleteImages = useCallback(async (urls) => {
        const targets = urls.filter(isCloudinaryUrl);
        if (!targets.length) return;
        try {
            await apiClient.post('api/uploads/delete', { urls: targets });
        } catch (err) {
            console.warn('Could not delete images from storage', targets, err);
        }
    }, []);

    return {
        isUploading,
        progress,
        uploadImages,
        deleteImages,
    };
};

export default useImageStorage;
