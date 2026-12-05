import { useState, useCallback } from 'react';
import apiClient from '../../util/ApiClients';

export const useReview = () => {
    const [review, setReview] = useState([]);
    const [reviewLoading, setReviewLoading] = useState(false);

    // Admin: all reviews.
    const fetchReviews = useCallback(async () => {
        setReviewLoading(true);
        try {
            const response = await apiClient.get('api/reviews');
            setReview(response.data);
            return response.data;
        } finally {
            setReviewLoading(false);
        }
    }, []);

    // Public: submit a review (hidden until approved).
    const createReview = useCallback(async (reviewData) => {
        const response = await apiClient.post('api/reviews', reviewData);
        return response.data;
    }, []);

    const setReviewActive = useCallback(async (reviewId, isActive) => {
        const response = await apiClient.put(`api/reviews/${reviewId}`, { isActive });
        setReview((prev) => prev.map((r) => (r.id === reviewId ? response.data : r)));
        return response.data;
    }, []);

    const deleteReview = useCallback(async (reviewId) => {
        await apiClient.delete(`api/reviews/${reviewId}`);
        setReview((prev) => prev.filter((r) => r.id !== reviewId));
    }, []);

    return {
        review,
        reviewLoading,
        fetchReviews,
        createReview,
        setReviewActive,
        deleteReview,
    };
};
