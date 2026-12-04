import apiClient from './apiClient';

export const staffService = {
  /**
   * Fetch all kitchen staff accounts for the authenticated admin's restaurant
   * GET /api/admin/staff/kitchen
   * @returns {Promise<Array>} List of StaffResponseDto
   */
  async getKitchenStaff() {
    const response = await apiClient.get('/admin/staff/kitchen');
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Create a new kitchen staff account for the authenticated admin's restaurant
   * POST /api/admin/staff/kitchen
   * @param {{ username: string, fullName: string, email: string, phoneNumber?: string, password: string }} dto
   * @returns {Promise<Object>} StaffResponseDto
   */
  async createKitchenStaff(dto) {
    const payload = {
      username: dto.username.trim(),
      fullName: dto.fullName.trim(),
      email: dto.email.trim(),
      phoneNumber: dto.phoneNumber ? dto.phoneNumber.trim() : '',
      password: dto.password,
    };

    const response = await apiClient.post('/admin/staff/kitchen', payload);
    return response.data;
  },
};

export default staffService;
