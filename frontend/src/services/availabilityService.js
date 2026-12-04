import apiClient from './apiClient';

export const availabilityService = {
  /**
   * Fetch all dishes for the authenticated kitchen staff's restaurant
   * GET /api/kitchen/availability-requests/dishes
   * @returns {Promise<Array>} List of KitchenDishDto
   */
  async getKitchenDishes() {
    const response = await apiClient.get('/kitchen/availability-requests/dishes');
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Submit a food availability change request (kitchen staff)
   * POST /api/kitchen/availability-requests
   * @param {{ dishId: number, requestedAvailability: boolean, reason: string }} dto
   * @returns {Promise<Object>} AvailabilityRequestResponseDto
   */
  async createRequest({ dishId, requestedAvailability, reason }) {
    const response = await apiClient.post('/kitchen/availability-requests', {
      dishId,
      requestedAvailability,
      reason: reason.trim(),
    });
    return response.data;
  },

  /**
   * Fetch availability requests submitted by the authenticated kitchen staff member
   * GET /api/kitchen/availability-requests
   * @returns {Promise<Array>} List of AvailabilityRequestResponseDto
   */
  async getMyRequests() {
    const response = await apiClient.get('/kitchen/availability-requests');
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Fetch availability requests for the authenticated admin's restaurant
   * GET /api/admin/availability-requests
   * @param {'PENDING'|'APPROVED'|'REJECTED'|null} status
   * @returns {Promise<Array>} List of AvailabilityRequestResponseDto
   */
  async getAdminRequests(status = null) {
    const params = status ? { status } : {};
    const response = await apiClient.get('/admin/availability-requests', { params });
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Approve a pending availability request
   * PATCH /api/admin/availability-requests/{requestId}/approve
   * @param {number} requestId
   * @param {string} adminRemarks
   * @returns {Promise<Object>} AvailabilityRequestResponseDto
   */
  async approveRequest(requestId, adminRemarks = '') {
    const body = adminRemarks?.trim() ? { adminRemarks: adminRemarks.trim() } : {};
    const response = await apiClient.patch(`/admin/availability-requests/${requestId}/approve`, body);
    return response.data;
  },

  /**
   * Reject a pending availability request
   * PATCH /api/admin/availability-requests/{requestId}/reject
   * @param {number} requestId
   * @param {string} adminRemarks
   * @returns {Promise<Object>} AvailabilityRequestResponseDto
   */
  async rejectRequest(requestId, adminRemarks = '') {
    const body = adminRemarks?.trim() ? { adminRemarks: adminRemarks.trim() } : {};
    const response = await apiClient.patch(`/admin/availability-requests/${requestId}/reject`, body);
    return response.data;
  },
};

export default availabilityService;
