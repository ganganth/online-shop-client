import { useState, useCallback } from 'react';
import apiClient from '../util/ApiClients';

export const MAX_IMAGE_SIZE_MB = 5;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Images uploaded to our own server live under /uploads/<folder>/ on the API.
export const isStoredImageUrl = (url) =>
    typeof url === 'string' && /\/uploads\/[a-z]+\/[^/]+$/.test(url.split('?')[0]);

export const validateImageFile = (file) => {
    if (!ALLOWED_TYPES.includes(file.type)) return `${file.name}: only JPG, PNG, WEBP or GIF images are allowed`;
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) return `${file.name}: image must be smaller than ${MAX_IMAGE_SIZE_MB}MB`;
    return null;
};

// Upload one file to our server, which saves it and returns its public URL.
const uploadToServer = async (file, folder, onProgress) => {
    const body = new FormData();
    body.append('file', file);
    const { data } = await apiClient.post('api/uploads', body, {
        params: { folder },
        // Lets the browser send it as multipart with the right boundary.
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => onProgress(e.loaded),
    });
    return data.url;
};

/**
 * Uploads admin images to our server and returns their public URLs.
 * Only a logged-in admin can upload or delete images.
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
                const url = await uploadToServer(file, folder, (bytes) => {
                    loaded[index] = Math.min(bytes, file.size);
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
        const targets = urls.filter(isStoredImageUrl);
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
