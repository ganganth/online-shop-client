export const BRAND_GOLD = '#bb8f08';
export const BRAND_DARK = '#0b0c0c';
export const PLACEHOLDER_IMAGE = '/images/logo.png';

// Reference number is derived from the product id (e.g. 1 -> #RJ001).
export const formatReference = (id) => `#RJ${String(id).padStart(3, '0')}`;

export const formatPrice = (price) =>
    price === null || price === undefined || price === ''
        ? '—'
        : `$${Number(price).toFixed(2)}`;

export const getImageUrls = (product) =>
    (product?.images || []).map((image) => image.imageUrl).filter(Boolean);

// Shape used by the public shop cards.
export const toShopItem = (product) => {
    const images = getImageUrls(product);
    return {
        id: product.id,
        images: images.length ? images : [PLACEHOLDER_IMAGE],
        title: product.name,
        description: product.description || '',
        price: formatPrice(product.price),
        quantity: product.quantity,
        ReferenceNo: formatReference(product.id),
    };
};
