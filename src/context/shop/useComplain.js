import { useState, useCallback } from 'react';
import apiClient from '../../util/ApiClients';

export const useComplain = () => {
    const [complain, setComplain] = useState([]);
    const [complainLoading, setComplainLoading] = useState(false);

    const fetchComplains = useCallback(async () => {
        setComplainLoading(true);
        try {
            const response = await apiClient.get('api/complains');
            setComplain(response.data);
            return response.data;
        } finally {
            setComplainLoading(false);
        }
    }, []);

    const createComplain = useCallback(async (complainData) => {
        const response = await apiClient.post('api/complains', complainData);
        return response.data;
    }, []);

    const deleteComplain = useCallback(async (complainId) => {
        await apiClient.delete(`api/complains/${complainId}`);
        setComplain((prev) => prev.filter((c) => c.id !== complainId));
    }, []);

    return {
        complain,
        complainLoading,
        fetchComplains,
        createComplain,
        deleteComplain,
    };
};
