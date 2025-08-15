import React, { useState, useMemo } from "react";
import { AppLayout } from "../components/AppLayout";
import type { BetaSignupFilter } from "../services/admin";
import {
  useBetaSignups,
  useBetaSignupStats,
  useSendEmailMutation,
  useDeleteBetaSignupMutation,
  useDeleteBetaSignupsMutation,
} from "../hooks";

const AdminDashboardPage: React.FC = () => {
  const [filter] = useState<BetaSignupFilter>({
    limit: 100,
    offset: 0,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Lazy load admin data only when component mounts
  const { data: signupsData, isLoading: isLoadingSignups } =
    useBetaSignups(filter);
  const { data: stats, isLoading: isLoadingStats } = useBetaSignupStats();

  // Use the new mutation hooks
  const sendEmailMutation = useSendEmailMutation();
  const deleteSignupMutation = useDeleteBetaSignupMutation();
  const deleteSignupsMutation = useDeleteBetaSignupsMutation();

  // Filter signups based on local search
  const filteredSignups = useMemo(() => {
    if (!signupsData?.data) return [];

    return signupsData.data.filter((signup) => {
      return (
        searchTerm === "" ||
        signup.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        signup.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        signup.organization.toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
  }, [signupsData?.data, searchTerm]);

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString();
  };

  const handleUserSelect = (userId: string) => {
    const newSelected = new Set(selectedUsers);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedUsers(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedUsers.size === filteredSignups.length) {
      setSelectedUsers(new Set());
    } else {
      setSelectedUsers(new Set(filteredSignups.map((signup) => signup.id)));
    }
  };

  const handleSendEmail = async () => {
    if (selectedUsers.size === 0 || !emailSubject.trim() || !emailBody.trim()) {
      alert("Please select users and fill in email subject and body");
      return;
    }

    try {
      await sendEmailMutation.mutateAsync({
        userIds: Array.from(selectedUsers),
        subject: emailSubject,
        body: emailBody,
      });

      alert(`Email sent successfully to ${selectedUsers.size} users!`);
      setShowEmailModal(false);
      setSelectedUsers(new Set());
      setEmailSubject("");
      setEmailBody("");
    } catch {
      alert("Failed to send email. Please try again.");
    }
  };

  const handleDeleteUsers = async () => {
    if (selectedUsers.size === 0) {
      alert("Please select users to delete");
      return;
    }

    try {
      await deleteSignupsMutation.mutateAsync(Array.from(selectedUsers));
      alert(`Successfully deleted ${selectedUsers.size} users!`);
      setSelectedUsers(new Set());
      setShowDeleteModal(false);
    } catch {
      alert("Failed to delete users. Please try again.");
    }
  };

  const handleDeleteSingleUser = async (userId: string, userName: string) => {
    if (
      !confirm(
        `Are you sure you want to delete ${userName}? This action cannot be undone.`,
      )
    ) {
      return;
    }

    try {
      await deleteSignupMutation.mutateAsync(userId);
      alert(`Successfully deleted ${userName}!`);
    } catch {
      alert("Failed to delete user. Please try again.");
    }
  };

  return (
    <AppLayout>
      <div className="p-6 bg-gray-50 min-h-full">
        {/* Simple Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-1">
            Admin Dashboard
          </h1>
          <p className="text-gray-600 text-sm">User management and overview</p>
        </div>

        {/* Simple Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h3 className="text-gray-500 text-xs uppercase font-medium">
              Total Beta Signups
            </h3>
            <p className="text-2xl font-bold mt-1">
              {isLoadingStats ? "..." : stats?.total || 0}
            </p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h3 className="text-gray-500 text-xs uppercase font-medium">
              This Week
            </h3>
            <p className="text-2xl font-bold mt-1">
              {isLoadingStats ? "..." : stats?.recent || 0}
            </p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h3 className="text-gray-500 text-xs uppercase font-medium">
              Newsletter
            </h3>
            <p className="text-2xl font-bold mt-1">
              {isLoadingStats ? "..." : stats?.newsletter_opt_in || 0}
            </p>
          </div>
        </div>

        {/* User Management */}
        <div className="bg-white rounded-lg shadow-sm">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-lg font-medium">
              Signups ({filteredSignups.length})
            </h2>
            <div className="flex items-center space-x-3">
              {selectedUsers.size > 0 && (
                <>
                  <button
                    onClick={() => setShowEmailModal(true)}
                    className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                    disabled={sendEmailMutation.isPending}
                  >
                    Send Email ({selectedUsers.size})
                  </button>
                  <button
                    onClick={() => setShowDeleteModal(true)}
                    className="px-3 py-1.5 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                    disabled={deleteSignupsMutation.isPending}
                  >
                    Delete ({selectedUsers.size})
                  </button>
                </>
              )}
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search signups..."
                className="px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          {isLoadingSignups ? (
            <div className="p-8 text-center text-gray-500">
              Loading beta signups...
            </div>
          ) : filteredSignups.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No beta signups found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      <input
                        type="checkbox"
                        checked={
                          selectedUsers.size === filteredSignups.length &&
                          filteredSignups.length > 0
                        }
                        onChange={handleSelectAll}
                        className="rounded border-gray-300"
                      />
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      User
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Organization
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Interest
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Joined
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredSignups.map((signup) => (
                    <tr key={signup.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedUsers.has(signup.id)}
                          onChange={() => handleUserSelect(signup.id)}
                          className="rounded border-gray-300"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {signup.name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {signup.email}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {signup.organization || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800 capitalize">
                          {signup.interest}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {formatDate(signup.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() =>
                            handleDeleteSingleUser(signup.id, signup.name)
                          }
                          className="text-red-600 hover:text-red-800 text-sm font-medium"
                          title={`Delete ${signup.name}`}
                          disabled={deleteSignupMutation.isPending}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-red-600">
                  Delete Users
                </h3>
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={deleteSignupsMutation.isPending}
                >
                  ✕
                </button>
              </div>

              <div className="mb-6">
                <p className="text-sm text-gray-600 mb-2">
                  Are you sure you want to delete {selectedUsers.size} selected
                  users?
                </p>
                <p className="text-sm text-red-600 font-medium">
                  This action cannot be undone.
                </p>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="px-3 py-2 text-gray-700 border border-gray-300 rounded hover:bg-gray-50"
                  disabled={deleteSignupsMutation.isPending}
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteUsers}
                  className="px-3 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={deleteSignupsMutation.isPending}
                >
                  {deleteSignupsMutation.isPending
                    ? "Deleting..."
                    : "Delete Users"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Email Modal */}
        {showEmailModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium">Send Email</h3>
                <button
                  onClick={() => setShowEmailModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={sendEmailMutation.isPending}
                >
                  ✕
                </button>
              </div>

              <p className="text-sm text-gray-600 mb-4">
                Sending to {selectedUsers.size} selected users
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Email subject..."
                    disabled={sendEmailMutation.isPending}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Message
                  </label>
                  <textarea
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    rows={6}
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Email message..."
                    disabled={sendEmailMutation.isPending}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowEmailModal(false)}
                  className="px-3 py-2 text-gray-700 border border-gray-300 rounded hover:bg-gray-50"
                  disabled={sendEmailMutation.isPending}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendEmail}
                  className="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={sendEmailMutation.isPending}
                >
                  {sendEmailMutation.isPending ? "Sending..." : "Send Email"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default AdminDashboardPage;
