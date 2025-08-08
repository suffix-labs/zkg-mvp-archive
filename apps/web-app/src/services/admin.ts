import { protectedApiRequest } from "../utils/api";

// Beta signup types
export interface BetaSignup {
  id: string;
  name: string;
  email: string;
  organization: string;
  interest: string;
  referral: string;
  newsletter: boolean;
  created_at: string;
  updated_at: string;
  days_ago: number;
}

export interface BetaSignupFilter {
  email?: string;
  interest?: string;
  organization?: string;
  newsletter?: boolean;
  start_date?: string;
  end_date?: string;
  limit?: number;
  offset?: number;
}

export interface BetaSignupsResponse {
  data: BetaSignup[];
  total: number;
  limit: number;
  offset: number;
}

export interface OrganizationStat {
  organization: string;
  count: number;
}

export interface DailySignupTrend {
  date: string;
  count: number;
}

export interface BetaSignupStats {
  total: number;
  recent: number;
  this_month: number;
  last_month: number;
  newsletter_opt_in: number;
  by_interest: Record<string, number>;
  by_organization: Record<string, number>;
  by_referral: Record<string, number>;
  daily_signups: Record<string, number>;
  top_organizations: OrganizationStat[];
  signup_trend: DailySignupTrend[];
}

class AdminService {
  // Get auth headers with token
  private getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem("auth_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Get beta signups with filtering and pagination
  async getBetaSignups(
    filter: BetaSignupFilter = {},
  ): Promise<BetaSignupsResponse> {
    const params = new URLSearchParams();

    if (filter.email) params.append("email", filter.email);
    if (filter.interest) params.append("interest", filter.interest);
    if (filter.organization) params.append("organization", filter.organization);
    if (filter.newsletter !== undefined)
      params.append("newsletter", filter.newsletter.toString());
    if (filter.start_date) params.append("start_date", filter.start_date);
    if (filter.end_date) params.append("end_date", filter.end_date);
    if (filter.limit) params.append("limit", filter.limit.toString());
    if (filter.offset) params.append("offset", filter.offset.toString());

    const queryString = params.toString();
    const endpoint = `/api/admin/beta-signups${queryString ? `?${queryString}` : ""}`;

    return protectedApiRequest<BetaSignupsResponse>(
      endpoint,
      {},
      this.getAuthHeaders,
    );
  }

  // Get beta signup statistics
  async getBetaSignupStats(): Promise<BetaSignupStats> {
    return protectedApiRequest<BetaSignupStats>(
      "/api/admin/beta-signups/stats",
      {},
      this.getAuthHeaders,
    );
  }

  // Export beta signups
  async exportBetaSignups(
    format: "csv" | "json" = "csv",
    filter: BetaSignupFilter = {},
  ): Promise<Blob> {
    const params = new URLSearchParams();
    params.append("format", format);

    if (filter.email) params.append("email", filter.email);
    if (filter.interest) params.append("interest", filter.interest);
    if (filter.organization) params.append("organization", filter.organization);
    if (filter.newsletter !== undefined)
      params.append("newsletter", filter.newsletter.toString());
    if (filter.start_date) params.append("start_date", filter.start_date);
    if (filter.end_date) params.append("end_date", filter.end_date);

    const queryString = params.toString();
    const endpoint = `/api/admin/beta-signups/export?${queryString}`;

    const token = localStorage.getItem("auth_token");
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(
      `${import.meta.env.VITE_API_URL || "http://localhost:8080"}${endpoint}`,
      {
        headers,
      },
    );

    if (!response.ok) {
      throw new Error(`Export failed: ${response.statusText}`);
    }

    return response.blob();
  }

  // Helper to download exported data
  downloadExport(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }

  // Send email to selected users
  async sendEmail(
    userIds: string[],
    subject: string,
    body: string,
  ): Promise<void> {
    const payload = {
      user_ids: userIds,
      subject,
      body,
    };

    return protectedApiRequest<void>(
      "/api/admin/send-email",
      {
        method: "POST",
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
      },
      this.getAuthHeaders,
    );
  }

  // Delete a single beta signup
  async deleteBetaSignup(signupId: string): Promise<void> {
    return protectedApiRequest<void>(
      `/api/admin/beta-signups/${signupId}`,
      {
        method: "DELETE",
      },
      this.getAuthHeaders,
    );
  }

  // Delete multiple beta signups
  async deleteBetaSignups(signupIds: string[]): Promise<void> {
    // Delete each signup individually
    const deletePromises = signupIds.map((id) => this.deleteBetaSignup(id));
    await Promise.all(deletePromises);
  }
}

export const adminService = new AdminService();
