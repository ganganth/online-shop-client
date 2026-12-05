import { useState, useCallback } from 'react';
import apiClient from '../../util/ApiClients';

export const useProduct = () => {
    const [product, setProduct] = useState([]);
    const [productLoading, setProductLoading] = useState(false);

    // activeOnly = true for the public shop.
    const fetchProducts = useCallback(async ({ activeOnly = false } = {}) => {
        setProductLoading(true);
        try {
            const response = await apiClient.get('api/products', {
                params: activeOnly ? { active: true } : undefined,
            });
            setProduct(response.data);
            return response.data;
        } finally {
            setProductLoading(false);
        }
    }, []);

    const createProduct = useCallback(async (productData) => {
        const response = await apiClient.post('api/products', productData);
        setProduct((prev) => [...prev, response.data]);
        return response.data;
    }, []);

    const updateProduct = useCallback(async (productId, updatedData) => {
        const response = await apiClient.put(`api/products/${productId}`, updatedData);
        setProduct((prev) => prev.map((p) => (p.id === productId ? response.data : p)));
        return response.data;
    }, []);

    const deleteProduct = useCallback(async (productId) => {
        const response = await apiClient.delete(`api/products/${productId}`);
        setProduct((prev) => prev.filter((p) => p.id !== productId));
        return response.data;
    }, []);

    return {
        product,
        productLoading,
        fetchProducts,
        createProduct,
        updateProduct,
        deleteProduct,
    };
};
