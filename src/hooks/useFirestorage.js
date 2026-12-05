import { useState, useCallback } from 'react';
import { ref, getDownloadURL, uploadBytesResumable, deleteObject } from 'firebase/storage';
import { storage, isFirebaseConfigured } from '../config/firebase';

export const MAX_IMAGE_SIZE_MB = 5;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const makeId = () =>
    (window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);

const extensionOf = (file) => {
    const fromName = file.name?.split('.').pop();
    if (fromName && fromName.length <= 5) return fromName.toLowerCase();
    return file.type.split('/')[1] || 'jpg';
};

export const isFirebaseUrl = (url) =>
    typeof url === 'string' && url.includes('firebasestorage.googleapis.com');

export const validateImageFile = (file) => {
    if (!ALLOWED_TYPES.includes(file.type)) return `${file.name}: only JPG, PNG, WEBP or GIF images are allowed`;
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) return `${file.name}: image must be smaller than ${MAX_IMAGE_SIZE_MB}MB`;
    return null;
};

/**
 * Uploads admin images to Firebase Storage and returns their public download URLs.
 * Only the URL is stored in the database (productImage.imageUrl).
 */
const useFirestorage = () => {
    const [isUploading, setIsUploading] = useState(false);
    const [progress, setProgress] = useState(0);

    const uploadImages = useCallback(async (files, folder = 'products') => {
        if (!files.length) return [];
        if (!isFirebaseConfigured) {
            throw new Error('Image upload is not configured (missing Firebase settings).');
        }

        setIsUploading(true);
        setProgress(0);

        const totals = files.map((f) => f.size);
        const loaded = files.map(() => 0);
        const grandTotal = totals.reduce((a, b) => a + b, 0) || 1;

        try {
            const urls = await Promise.all(
                files.map((file, index) => new Promise((resolve, reject) => {
                    const imageRef = ref(storage, `${folder}/${makeId()}.${extensionOf(file)}`);
                    const task = uploadBytesResumable(imageRef, file, { contentType: file.type });

                    task.on(
                        'state_changed',
                        (snapshot) => {
                            loaded[index] = snapshot.bytesTransferred;
                            setProgress(Math.round((loaded.reduce((a, b) => a + b, 0) / grandTotal) * 100));
                        },
                        reject,
                        async () => {
                            try {
                                resolve(await getDownloadURL(task.snapshot.ref));
                            } catch (err) {
                                reject(err);
                            }
                        }
                    );
                }))
            );
            return urls;
        } finally {
            setIsUploading(false);
        }
    }, []);

    // Best effort: a failed delete only leaves an orphan file in storage.
    const deleteImages = useCallback(async (urls) => {
        if (!isFirebaseConfigured) return;
        await Promise.all(
            urls.filter(isFirebaseUrl).map((url) =>
                deleteObject(ref(storage, url)).catch((err) => {
                    console.warn('Could not delete image from storage', url, err);
                })
            )
        );
    }, []);

    return {
        isUploading,
        progress,
        uploadImages,
        deleteImages,
    };
};

export default useFirestorage;
