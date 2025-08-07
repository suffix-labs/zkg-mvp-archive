import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "../components/AppLayout";
import { adminService, type BetaSignupFilter } from "../services/admin";

export const AdminDashboardPage: React.FC = () => {
  const [filter, setFilter] = useState<BetaSignupFilter>({
    limit: 50,
    offset: 0,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedInterest, setSelectedInterest] = useState("");
  const [selectedNewsletter, setSelectedNewsletter] = useState<string>("");

  // Fetch beta signups
  const { data: signupsData, isLoading: isLoadingSignups } = useQuery({
    queryKey: ["admin-beta-signups", filter],
    queryFn: () => adminService.getBetaSignups(filter),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Fetch beta signup stats
  const { data: stats, isLoading: isLoadingStats } = useQuery({
    queryKey: ["admin-beta-signup-stats"],
    queryFn: () => adminService.getBetaSignupStats(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Filter signups based on local search
  const filteredSignups = useMemo(() => {
    if (!signupsData?.data) return [];
    
    return signupsData.data.filter((signup) => {
      const matchesSearch = searchTerm === "" || 
        signup.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        signup.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        signup.organization.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesInterest = selectedInterest === "" || signup.interest === selectedInterest;
      
      const matchesNewsletter = selectedNewsletter === "" || 
        (selectedNewsletter === "true" && signup.newsletter) ||
        (selectedNewsletter === "false" && !signup.newsletter);
      
      return matchesSearch && matchesInterest && matchesNewsletter;
    });
  }, [signupsData?.data, searchTerm, selectedInterest, selectedNewsletter]);

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString();
  };


  const getDaysAgoText = (daysAgo: number): string => {
    if (daysAgo === 0) return "Today";
    if (daysAgo === 1) return "Yesterday";
    return `${daysAgo} days ago`;
  };

  const handleExport = async (format: "csv" | "json") => {
    try {
      const exportFilter = {
        ...filter,
        email: searchTerm || undefined,
        interest: selectedInterest || undefined,
        newsletter: selectedNewsletter ? selectedNewsletter === "true" : undefined,
      };
      const blob = await adminService.exportBetaSignups(format, exportFilter);
      const filename = `beta_signups_${new Date().toISOString().split('T')[0]}.${format}`;
      adminService.downloadExport(blob, filename);
    } catch (error) {
      console.error("Export failed:", error);
      alert("Export failed. Please try again.");
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedInterest("");
    setSelectedNewsletter("");
    setFilter({ limit: 50, offset: 0 });
  };

  const applyServerFilters = () => {
    setFilter({
      limit: 50,
      offset: 0,
      email: searchTerm || undefined,
      interest: selectedInterest || undefined,
      newsletter: selectedNewsletter ? selectedNewsletter === "true" : undefined,
    });
  };

  const interests = ["research", "clinical", "personal", "industry", "other"];

  return (
    <AppLayout>
      <div className="p-8 bg-gray-50 min-h-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Admin Dashboard
          </h1>
          <p className="text-gray-600">
            Manage beta signups and platform statistics
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Total Signups
            </h3>
            {isLoadingStats ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">{stats?.total || 0}</p>
                <p className="text-gray-600 text-sm mt-2">
                  {stats?.newsletter_opt_in || 0} newsletter subscribers
                </p>
              </>
            )}
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Recent Signups
            </h3>
            {isLoadingStats ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">{stats?.recent || 0}</p>
                <p className="text-gray-600 text-sm mt-2">Last 7 days</p>
              </>
            )}
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-purple-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              This Month
            </h3>
            {isLoadingStats ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">{stats?.this_month || 0}</p>
                <p className="text-gray-600 text-sm mt-2">
                  {stats?.last_month || 0} last month
                </p>
              </>
            )}
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-yellow-500">
            <h3 className="text-gray-500 text-sm uppercase font-semibold">
              Top Interest
            </h3>
            {isLoadingStats ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold">
                  {stats?.by_interest ? 
                    Object.entries(stats.by_interest).reduce((a, b) => a[1] > b[1] ? a : b)[1] 
                    : 0}
                </p>
                <p className="text-gray-600 text-sm mt-2">
                  {stats?.by_interest ? 
                    Object.entries(stats.by_interest).reduce((a, b) => a[1] > b[1] ? a : b)[0] 
                    : "N/A"}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Interest Breakdown */}
        {stats?.by_interest && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">Signups by Interest</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {Object.entries(stats.by_interest).map(([interest, count]) => (
                <div key={interest} className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{count}</div>
                  <div className="text-sm text-gray-600 capitalize">{interest}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Beta Signups</h2>
            <div className="flex space-x-2">
              <button
                onClick={() => handleExport("csv")}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                Export CSV
              </button>
              <button
                onClick={() => handleExport("json")}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Export JSON
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search name, email, or organization"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Interest
              </label>
              <select
                value={selectedInterest}
                onChange={(e) => setSelectedInterest(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All interests</option>
                {interests.map((interest) => (
                  <option key={interest} value={interest}>
                    {interest.charAt(0).toUpperCase() + interest.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Newsletter
              </label>
              <select
                value={selectedNewsletter}
                onChange={(e) => setSelectedNewsletter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All users</option>
                <option value="true">Newsletter subscribers</option>
                <option value="false">Non-subscribers</option>
              </select>
            </div>

            <div className="flex items-end space-x-2">
              <button
                onClick={applyServerFilters}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Apply Filters
              </button>
              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Signups Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold">
              {isLoadingSignups ? "Loading..." : `${filteredSignups.length} signups`}
              {signupsData?.total && signupsData.total > filteredSignups.length && 
                ` (${signupsData.total} total)`}
            </h3>
          </div>

          {isLoadingSignups ? (
            <div className="p-8">
              <div className="animate-pulse space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex space-x-4">
                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/6"></div>
                  </div>
                ))}
              </div>
            </div>
          ) : filteredSignups.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No signups found matching your filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Name & Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Organization
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Interest
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Newsletter
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Signed Up
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Referral
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredSignups.map((signup) => (
                    <tr key={signup.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {signup.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {signup.email}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {signup.organization || "—"}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 capitalize">
                          {signup.interest}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {signup.newsletter ? (
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                            ✓ Yes
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                            No
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {formatDate(signup.created_at)}
                        </div>
                        <div className="text-sm text-gray-500">
                          {getDaysAgoText(signup.days_ago)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {signup.referral || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top Organizations */}
        {stats?.top_organizations && stats.top_organizations.length > 0 && (
          <div className="mt-8 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Top Organizations</h2>
            <div className="space-y-3">
              {stats.top_organizations.slice(0, 10).map((org, index) => (
                <div key={org.organization} className="flex justify-between items-center">
                  <div className="flex items-center">
                    <span className="text-sm font-medium text-gray-500 w-6">
                      #{index + 1}
                    </span>
                    <span className="text-sm text-gray-900 ml-2">
                      {org.organization}
                    </span>
                  </div>
                  <span className="text-sm font-medium text-blue-600">
                    {org.count} signups
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};