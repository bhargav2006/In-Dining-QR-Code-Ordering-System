import apiClient from './apiClient';

export const kitchenPreparationService = {
  /**
   * Fetch kitchen order items for the authenticated kitchen staff's restaurant.
   * GET /api/kitchen/preparation/items
   * @param {'PLACED'|'COOKING'|'READY_FOR_DELIVERY'|null} status
   * @returns {Promise<Array>} List of KitchenOrderItemDto
   */
  async getPreparationItems(status = null) {
    const params = status ? { status } : {};
    const response = await apiClient.get('/kitchen/preparation/items', { params });
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Claim a PLACED item and start cooking.
   * PATCH /api/kitchen/preparation/items/{itemId}/start-cooking
   * @param {number} itemId
   * @returns {Promise<Object>} Updated KitchenOrderItemDto
   */
  async startCooking(itemId) {
    const response = await apiClient.patch(`/kitchen/preparation/items/${itemId}/start-cooking`);
    return response.data;
  },

  /**
   * Mark a COOKING item assigned to the current kitchen staff as ready for delivery.
   * PATCH /api/kitchen/preparation/items/{itemId}/mark-ready
   * @param {number} itemId
   * @returns {Promise<Object>} Updated KitchenOrderItemDto
   */
  async markReady(itemId) {
    const response = await apiClient.patch(`/kitchen/preparation/items/${itemId}/mark-ready`);
    return response.data;
  },
};

export default kitchenPreparationService;
