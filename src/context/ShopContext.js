import { createContext, useContext, useMemo } from 'react';
import { useComplain } from './shop/useComplain';
import { useProduct } from './shop/useProduct';
import { useReview } from './shop/useReview';

export const ShopContext = createContext(null);

export const useShop = () => {
    const context = useContext(ShopContext);
    if (!context) throw new Error('useShop must be used inside <ShopProvider>');
    return context;
};

export const ShopProvider = ({ children }) => {
    const complainState = useComplain();
    const productState = useProduct();
    const reviewState = useReview();

    const value = useMemo(
        () => ({ ...complainState, ...productState, ...reviewState }),
        [complainState, productState, reviewState]
    );

    return (
        <ShopContext.Provider value={value}>
            {children}
        </ShopContext.Provider>
    );
};
