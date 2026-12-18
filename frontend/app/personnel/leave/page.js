"use client";

import React, { useState, useEffect } from 'react';

export default function LeaveManagement() {
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaveRequests();
  }, []);

  const fetchLeaveRequests = async () => {
    try {
      const response = await fetch('/api/leave-requests');
      if (response.ok) {
        const data = await response.json();
        setLeaveRequests(data);
      } else {
        console.error("Failed to fetch leave requests");
      }
    } catch (error) {
      console.error("Error fetching leave requests:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const response = await fetch(`/api/leave-requests/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });

      if (response.ok) {
        setLeaveRequests(leaveRequests.map(req => 
          req.id === id ? { ...req, status } : req
        ));
      } else {
        console.error(`Failed to update status to ${status}`);
      }
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading leave requests...</div>;
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold mb-8 text-gray-800 dark:text-white">Leave Management</h1>
      
      <div className="glass-panel overflow-hidden rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50 backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Officer Name</th>
                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Start Date</th>
                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">End Date</th>
                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Type</th>
                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Reason</th>
                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300">Status</th>
                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {leaveRequests.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-gray-500">No leave requests found.</td>
                </tr>
              ) : (
                leaveRequests.map((request) => (
                  <tr key={request.id} className="hover:bg-white/40 dark:hover:bg-gray-700/40 transition-colors">
                    <td className="p-4 text-gray-800 dark:text-gray-200">{request.officerName}</td>
                    <td className="p-4 text-gray-800 dark:text-gray-200">{new Date(request.startDate).toLocaleDateString()}</td>
                    <td className="p-4 text-gray-800 dark:text-gray-200">{new Date(request.endDate).toLocaleDateString()}</td>
                    <td className="p-4 text-gray-800 dark:text-gray-200 capitalize">{request.type}</td>
                    <td className="p-4 text-gray-600 dark:text-gray-400 max-w-xs truncate" title={request.reason}>{request.reason}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        request.status === 'Approved' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                        request.status === 'Rejected' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                      }`}>
                        {request.status || 'Pending'}
                      </span>
                    </td>
                    <td className="p-4 text-center space-x-2">
                      <button 
                        onClick={() => updateStatus(request.id, 'Approved')}
                        disabled={request.status === 'Approved'}
                        className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-md transition-colors text-sm font-medium"
                      >
                        Approve
                      </button>
                      <button 
                        onClick={() => updateStatus(request.id, 'Rejected')}
                        disabled={request.status === 'Rejected'}
                        className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white rounded-md transition-colors text-sm font-medium"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
