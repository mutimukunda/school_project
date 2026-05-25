import React, { useState } from "react";
import axios from "axios";

function Report() {
  const [activeTab, setActiveTab] = useState("appointment");
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [error, setError] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    patientId: "",
    doctorCode: "",
    status: "All"
  });

  const API_BASE = "http://localhost:5000/api/reports";

  // Load Appointment History
  const loadAppointmentHistory = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);
      if (filters.patientId) params.append("patientId", filters.patientId);
      if (filters.doctorCode) params.append("doctorCode", filters.doctorCode);
      if (filters.status !== "All") params.append("status", filters.status);
      
      const url = params.toString() ? `${API_BASE}/appointment-history?${params}` : `${API_BASE}/appointment-history`;
      const res = await axios.get(url, { withCredentials: true });
      setReportData(res.data);
    } catch (err) {
      setError("Failed to load appointment history");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Load Doctors List
  const loadDoctorsList = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API_BASE}/doctors-list`, { withCredentials: true });
      setReportData(res.data);
    } catch (err) {
      setError("Failed to load doctors list");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Load Patients List
  const loadPatientsList = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API_BASE}/patients-list`, { withCredentials: true });
      setReportData(res.data);
    } catch (err) {
      setError("Failed to load patients list");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Load Treatment Summary
  const loadTreatmentSummary = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API_BASE}/treatment-summary`, { withCredentials: true });
      setReportData(res.data);
    } catch (err) {
      setError("Failed to load treatment summary");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setReportData(null);
    setError("");
    setShowFilters(false);
    
    if (tab === "appointment") {
      setReportData(null);
    } else if (tab === "doctors") {
      loadDoctorsList();
    } else if (tab === "patients") {
      loadPatientsList();
    } else if (tab === "treatment") {
      loadTreatmentSummary();
    }
  };

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value
    });
  };

  const exportToCSV = () => {
    if (!reportData || !reportData.data) {
      setError("No data to export");
      return;
    }

    let dataToExport = [];
    let filename = "";

    if (activeTab === "appointment" && reportData.data) {
      dataToExport = reportData.data;
      filename = "appointment_history";
    } else if (activeTab === "doctors" && reportData.data) {
      dataToExport = reportData.data;
      filename = "doctors_list";
    } else if (activeTab === "patients" && reportData.data) {
      dataToExport = reportData.data;
      filename = "patients_list";
    } else if (activeTab === "treatment" && reportData.data?.treatment_details) {
      dataToExport = reportData.data.treatment_details;
      filename = "treatment_summary";
    }

    if (dataToExport.length === 0) {
      setError("No data to export");
      return;
    }

    const headers = Object.keys(dataToExport[0]);
    const csvRows = [headers.join(",")];
    
    for (const row of dataToExport) {
      const values = headers.map(header => {
        const value = row[header] || "";
        return `"${String(value).replace(/"/g, '""')}"`;
      });
      csvRows.push(values.join(","));
    }
    
    const csvContent = csvRows.join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.setAttribute("download", `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const printReport = () => {
    const printContent = document.getElementById("report-content").innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>${reportData?.report_type || "Report"}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; margin: 20px; }
            h1 { color: #1e40af; text-align: center; }
            .header { text-align: center; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
            th { background-color: #2563eb; color: white; }
            tr:nth-child(even) { background-color: #f3f4f6; }
            .footer { margin-top: 20px; text-align: center; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          ${printContent}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case "scheduled":
        return <span className="px-3 py-1 inline-flex items-center gap-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">📅 Scheduled</span>;
      case "completed":
        return <span className="px-3 py-1 inline-flex items-center gap-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">✅ Completed</span>;
      case "cancelled":
        return <span className="px-3 py-1 inline-flex items-center gap-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">❌ Cancelled</span>;
      default:
        return <span className="px-3 py-1 inline-flex items-center gap-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">{status}</span>;
    }
  };

  const tabs = [
    { id: "appointment", name: "Appointment History", icon: "📅", color: "blue" },
    { id: "doctors", name: "Doctors List", icon: "👨‍⚕️", color: "purple" },
    { id: "patients", name: "Patients List", icon: "👤", color: "green" },
    { id: "treatment", name: "Treatment Summary", icon: "💊", color: "orange" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-700 via-purple-700 to-indigo-800 text-white shadow-xl relative overflow-hidden">
        <div className="absolute inset-0 bg-black opacity-20"></div>
        <div className="relative max-w-7xl mx-auto px-6 py-10">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-5xl">📊</span>
            <h1 className="text-4xl font-bold tracking-tight">Reports Dashboard</h1>
          </div>
          <p className="text-blue-100 text-lg mt-2">Comprehensive analytics and reports for hospital management</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-6 mt-6">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`group relative px-6 py-3 rounded-lg font-medium text-sm transition-all duration-200 flex items-center gap-2 ${
                activeTab === tab.id
                  ? `bg-${tab.color}-600 text-white shadow-lg transform -translate-y-0.5`
                  : `bg-white text-gray-600 hover:bg-${tab.color}-50 hover:text-${tab.color}-600 shadow-sm`
              }`}
            >
              <span className="text-xl">{tab.icon}</span>
              {tab.name}
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 w-2 h-2 bg-white rounded-full"></span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Filters Card for Appointment History */}
        {activeTab === "appointment" && (
          <div className="bg-white rounded-2xl shadow-lg mb-6 overflow-hidden transition-all duration-300">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="w-full px-6 py-4 flex items-center justify-between bg-gradient-to-r from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-200 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="text-xl">🔍</span>
                <span className="font-semibold text-gray-700">Advanced Filters</span>
              </div>
              <svg
                className={`w-5 h-5 transform transition-transform ${showFilters ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            {showFilters && (
              <div className="p-6 border-t border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                    <input
                      type="date"
                      name="startDate"
                      value={filters.startDate}
                      onChange={handleFilterChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                    <input
                      type="date"
                      name="endDate"
                      value={filters.endDate}
                      onChange={handleFilterChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Patient ID</label>
                    <input
                      type="text"
                      name="patientId"
                      placeholder="Enter Patient ID"
                      value={filters.patientId}
                      onChange={handleFilterChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Doctor Code</label>
                    <input
                      type="text"
                      name="doctorCode"
                      placeholder="Enter Doctor Code"
                      value={filters.doctorCode}
                      onChange={handleFilterChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                    <select
                      name="status"
                      value={filters.status}
                      onChange={handleFilterChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    >
                      <option value="All">All Status</option>
                      <option value="Scheduled">Scheduled</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
                <div className="mt-4 flex gap-3">
                  <button
                    onClick={loadAppointmentHistory}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
                  >
                    <span>🔄</span>
                    Generate Report
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        {reportData && (
          <div className="flex flex-wrap gap-3 mb-6">
            <button
              onClick={exportToCSV}
              className="px-5 py-2.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 transition-all shadow-md hover:shadow-lg flex items-center gap-2"
            >
              <span>📥</span>
              Export to CSV
            </button>
            <button
              onClick={printReport}
              className="px-5 py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all shadow-md hover:shadow-lg flex items-center gap-2"
            >
              <span>🖨️</span>
              Print Report
            </button>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-lg shadow-sm">
            <div className="flex items-center gap-2">
              <span>❌</span>
              {error}
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="relative">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600"></div>
            </div>
            <p className="mt-4 text-gray-600 font-medium">Loading report data...</p>
          </div>
        )}

        {/* Report Content */}
        {!loading && reportData && (
          <div id="report-content" className="bg-white rounded-2xl shadow-xl overflow-hidden">
            {/* Report Header */}
            <div className="bg-gradient-to-r from-gray-800 to-gray-900 text-white px-8 py-6">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-bold">{reportData.report_type}</h2>
                  <p className="text-gray-300 text-sm mt-2 flex items-center gap-2">
                    <span>📅</span>
                    Generated: {new Date(reportData.generated_date).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold">{reportData.total || reportData.data?.length || 0}</p>
                  <p className="text-gray-300 text-sm">Total Records</p>
                </div>
              </div>
            </div>

            {/* Report Tables */}
            <div className="p-6 overflow-x-auto">
              {/* Appointment History Table */}
              {activeTab === "appointment" && reportData.data && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-blue-50 rounded-xl p-4 text-center">
                      <p className="text-2xl font-bold text-blue-600">{reportData.data.length}</p>
                      <p className="text-sm text-gray-600">Total Appointments</p>
                    </div>
                    <div className="bg-green-50 rounded-xl p-4 text-center">
                      <p className="text-2xl font-bold text-green-600">
                        {reportData.data.filter(a => a.status === "Completed").length}
                      </p>
                      <p className="text-sm text-gray-600">Completed</p>
                    </div>
                    <div className="bg-yellow-50 rounded-xl p-4 text-center">
                      <p className="text-2xl font-bold text-yellow-600">
                        {reportData.data.filter(a => a.status === "Scheduled").length}
                      </p>
                      <p className="text-sm text-gray-600">Scheduled</p>
                    </div>
                    <div className="bg-red-50 rounded-xl p-4 text-center">
                      <p className="text-2xl font-bold text-red-600">
                        {reportData.data.filter(a => a.status === "Cancelled").length}
                      </p>
                      <p className="text-sm text-gray-600">Cancelled</p>
                    </div>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="min-w-full">
                      <thead>
                        <tr className="bg-gradient-to-r from-gray-100 to-gray-200">
                            <td>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Patient Name</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Doctor</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Specialization</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date & Time</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Diagnosis</th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Treatment</th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Status</th>
                        </td>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {reportData.data.map((item, idx) => (
                          <tr key={idx} className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.patient_name}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{item.doctor_name}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{item.specialization || "-"}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{new Date(item.appointment_date).toLocaleString()}</td>
                            <td className="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">{item.diagnosis || "-"}</td>
                            <td className="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">{item.treatment || "-"}</td>
                            <td className="px-4 py-3 text-center">{getStatusBadge(item.status)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Doctors List Table */}
              {activeTab === "doctors" && reportData.data && (
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead>
                      <tr className="bg-gradient-to-r from-purple-100 to-purple-200">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Code</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Doctor Name</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Specialization</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Contact</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Hire Date</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Total Apps</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Completed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {reportData.data.map((doctor, idx) => (
                        <tr key={idx} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 text-sm font-mono font-bold text-gray-900">{doctor.doctor_code}</td>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">{doctor.doctor_name}</td>
                          <td className="px-4 py-3 text-sm">
                            <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs">{doctor.specialization || "-"}</span>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <div className="flex flex-col gap-1">
                              {doctor.telephone && <span className="flex items-center gap-1 text-xs">📞 {doctor.telephone}</span>}
                              {doctor.email && <span className="flex items-center gap-1 text-xs">✉️ {doctor.email}</span>}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">{doctor.hire_date || "-"}</td>
                          <td className="px-4 py-3 text-center text-sm font-semibold text-blue-600">{doctor.total_appointments || 0}</td>
                          <td className="px-4 py-3 text-center text-sm font-semibold text-green-600">{doctor.completed_appointments || 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Patients List Table */}
              {activeTab === "patients" && reportData.data && (
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead>
                      <tr className="bg-gradient-to-r from-green-100 to-green-200">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">ID</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Patient Name</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Gender</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Contact</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Address</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Reg Date</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Visits</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Last Visit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {reportData.data.map((patient, idx) => (
                        <tr key={idx} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 text-sm font-mono font-bold text-gray-900">{patient.patient_id}</td>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">{patient.patient_name}</td>
                          <td className="px-4 py-3 text-sm">
                            <span className={`px-2 py-1 rounded-full text-xs ${patient.gender === 'Male' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'}`}>
                              {patient.gender || "-"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            {patient.telephone && <span className="flex items-center gap-1 text-xs">📞 {patient.telephone}</span>}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">
                            {patient.address && <span className="flex items-center gap-1">📍 {patient.address}</span>}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">{patient.registration_date || "-"}</td>
                          <td className="px-4 py-3 text-center text-sm font-semibold text-blue-600">{patient.total_appointments || 0}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">{patient.last_visit ? new Date(patient.last_visit).toLocaleDateString() : "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Treatment Summary */}
              {activeTab === "treatment" && reportData.data && (
                <div className="space-y-8">
                  <div>
                    <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="text-2xl">💊</span>
                      Treatment Details
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="min-w-full">
                        <thead>
                          <tr className="bg-gradient-to-r from-orange-100 to-orange-200">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Diagnosis</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Treatment</th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Total Cases</th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Completed</th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Pending</th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Unique Patients</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {reportData.data.treatment_details?.map((item, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.diagnosis}</td>
                              <td className="px-4 py-3 text-sm text-gray-700">{item.treatment || "-"}</td>
                              <td className="px-4 py-3 text-center text-sm font-semibold text-blue-600">{item.total_cases}</td>
                              <td className="px-4 py-3 text-center text-sm font-semibold text-green-600">{item.completed_cases}</td>
                              <td className="px-4 py-3 text-center text-sm font-semibold text-yellow-600">{item.pending_cases}</td>
                              <td className="px-4 py-3 text-center text-sm text-gray-700">{item.unique_patients}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <span className="text-2xl">📋</span>
                      Top 10 Diagnosis
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {reportData.data.top_diagnosis?.map((item, idx) => (
                        <div key={idx} className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-4 flex justify-between items-center hover:shadow-md transition">
                          <span className="font-medium text-gray-800">{item.diagnosis}</span>
                          <span className="bg-purple-500 text-white px-3 py-1 rounded-full text-sm font-bold">{item.frequency} cases</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Report Footer */}
            <div className="bg-gray-50 px-8 py-4 border-t border-gray-200">
              <p className="text-center text-xs text-gray-500">
                This report was generated automatically by Hospital Management System. 
                For any inquiries, please contact the administrator.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Report;