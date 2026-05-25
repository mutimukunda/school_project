import React, { useState, useEffect } from "react";
import Patient_management from "./Patient_management";
import Doctor_management from "./Doctor_management";
import Appointment_management from "./Appointment_management";
import Report from "./Report";

function Dashboard({ showpage }) {
  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [userName, setUserName] = useState("");

  // Get user info from session
  useEffect(() => {
    const getUserInfo = async () => {
      try {
        const response = await fetch("http://localhost:5000/api/session", {
          credentials: "include",
        });
        const data = await response.json();
        if (data.loggedIn) {
          setUserName(data.user.username);
        }
      } catch (error) {
        console.error("Error getting user info:", error);
      }
    };
    getUserInfo();
  }, []);

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to logout?")) {
      try {
        await fetch("http://localhost:5000/api/logout", {
          method: "POST",
          credentials: "include",
        });
        alert("Logged out successfully!");
        showpage("Login_form");
      } catch (error) {
        console.error("Logout error:", error);
        alert("Error logging out");
      }
    }
  };

  const menuItems = [
    { id: "dashboard", name: "Dashboard", icon: "📊", color: "bg-gradient-to-r from-blue-500 to-blue-600" },
    { id: "patients", name: "Patients", icon: "👥", color: "bg-gradient-to-r from-green-500 to-green-600" },
    { id: "doctors", name: "Doctors", icon: "👨‍⚕️", color: "bg-gradient-to-r from-purple-500 to-purple-600" },
    { id: "appointments", name: "Appointments", icon: "📅", color: "bg-gradient-to-r from-orange-500 to-orange-600" },
    { id: "reports", name: "Reports", icon: "📋", color: "bg-gradient-to-r from-red-500 to-red-600" },
  ];

  // Get current date and time
  const currentDateTime = new Date().toLocaleString();

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar Menu */}
      <div className="fixed left-0 top-0 h-full w-64 bg-gradient-to-b from-gray-900 to-gray-800 text-white shadow-2xl z-50">
        {/* Logo / Header */}
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🏥</span>
            <div>
              <h1 className="text-xl font-bold text-cyan-400">HMS</h1>
              <p className="text-xs text-gray-400">Hospital Management</p>
            </div>
          </div>
        </div>

        {/* User Info */}
        <div className="p-4 border-b border-gray-700 bg-gray-800/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-cyan-500 rounded-full flex items-center justify-center text-lg">
              👤
            </div>
            <div>
              <p className="text-sm font-semibold">{userName || "User"}</p>
              <p className="text-xs text-gray-400">Administrator</p>
            </div>
          </div>
        </div>

        {/* Menu Items */}
        <nav className="flex-1 py-6">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveMenu(item.id)}
              className={`w-full flex items-center gap-3 px-6 py-3 transition-all duration-200 ${
                activeMenu === item.id
                  ? `${item.color} text-white shadow-lg`
                  : "text-gray-300 hover:bg-gray-700 hover:text-white"
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className="font-medium">{item.name}</span>
              {activeMenu === item.id && (
                <span className="ml-auto w-1 h-8 bg-white rounded-full"></span>
              )}
            </button>
          ))}
        </nav>

        {/* Logout Button */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-700">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 bg-red-600 hover:bg-red-700 rounded-lg transition-all duration-200 text-white font-medium"
          >
            <span className="text-xl">🚪</span>
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="ml-64">
        {/* Top Navbar */}
        <div className="fixed top-0 right-0 left-64 bg-white shadow-md z-40">
          <div className="flex justify-between items-center px-8 py-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                {menuItems.find(m => m.id === activeMenu)?.name || "Dashboard"}
              </h2>
              <p className="text-sm text-gray-500">{currentDateTime}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <button className="text-gray-600 hover:text-gray-800">
                  <span className="text-2xl">🔔</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-cyan-500 rounded-full flex items-center justify-center text-sm">
                  👤
                </div>
                <span className="text-sm font-medium text-gray-700">{userName || "User"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div className="mt-16 p-6">
          {activeMenu === "dashboard" && <DashboardHome />}
          {activeMenu === "patients" && <Patient_management />}
          {activeMenu === "doctors" && <Doctor_management />}
          {activeMenu === "appointments" && <Appointment_management />}
          {activeMenu === "reports" && <Report />}
        </div>
      </div>
    </div>
  );
}

// Dashboard Home Component
function DashboardHome() {
  const [stats, setStats] = useState({
    totalPatients: 0,
    totalDoctors: 0,
    totalAppointments: 0,
    completedAppointments: 0,
    pendingAppointments: 0
  });
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch patients
      const patientsRes = await fetch("http://localhost:5000/api/patients", {
        credentials: "include",
      });
      const patients = await patientsRes.json();

      // Fetch doctors
      const doctorsRes = await fetch("http://localhost:5000/api/doctors", {
        credentials: "include",
      });
      const doctors = await doctorsRes.json();

      // Fetch appointments
      const appointmentsRes = await fetch("http://localhost:5000/api/appointments", {
        credentials: "include",
      });
      const appointments = await appointmentsRes.json();

      setStats({
        totalPatients: patients.length || 0,
        totalDoctors: doctors.length || 0,
        totalAppointments: appointments.length || 0,
        completedAppointments: appointments.filter(a => a.status === "Completed").length || 0,
        pendingAppointments: appointments.filter(a => a.status === "Scheduled").length || 0
      });
      setRecentAppointments(appointments.slice(0, 5));
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: "Total Patients", value: stats.totalPatients, icon: "👥", color: "bg-blue-500", bgColor: "bg-blue-50", textColor: "text-blue-600" },
    { title: "Total Doctors", value: stats.totalDoctors, icon: "👨‍⚕️", color: "bg-purple-500", bgColor: "bg-purple-50", textColor: "text-purple-600" },
    { title: "Total Appointments", value: stats.totalAppointments, icon: "📅", color: "bg-orange-500", bgColor: "bg-orange-50", textColor: "text-orange-600" },
    { title: "Completed", value: stats.completedAppointments, icon: "✅", color: "bg-green-500", bgColor: "bg-green-50", textColor: "text-green-600" },
    { title: "Pending", value: stats.pendingAppointments, icon: "⏳", color: "bg-yellow-500", bgColor: "bg-yellow-50", textColor: "text-yellow-600" },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white">
        <h2 className="text-3xl font-bold">Welcome back! 👋</h2>
        <p className="text-blue-100 mt-2">Here's what's happening with your hospital today.</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        {statCards.map((card, index) => (
          <div key={index} className={`${card.bgColor} rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-4xl">{card.icon}</span>
              <span className={`${card.textColor} text-2xl font-bold`}>{card.value}</span>
            </div>
            <h3 className="text-gray-700 font-medium">{card.title}</h3>
          </div>
        ))}
      </div>

      {/* Recent Appointments */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-6 py-4">
          <h3 className="text-xl font-semibold text-white">Recent Appointments</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Patient</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Doctor</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {recentAppointments.map((appointment, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {appointment.firstname} {appointment.lastname}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">{appointment.doctorname}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {new Date(appointment.appointmentdate).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      appointment.status === "Completed" ? "bg-green-100 text-green-800" :
                      appointment.status === "Scheduled" ? "bg-blue-100 text-blue-800" :
                      "bg-red-100 text-red-800"
                    }`}>
                      {appointment.status}
                    </span>
                  </td>
                </tr>
              ))}
              {recentAppointments.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-gray-500">
                    No appointments found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;