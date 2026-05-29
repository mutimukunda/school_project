import React, { useState, useEffect } from "react";
import Patient_management from "./Patient_management";
import Doctor_management from "./Doctor_management";
import Appointment_management from "./Appointment_management";
import Report from "./Report";

function Dashboard({ showpage }) {
  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [userName, setUserName] = useState("");
  const [currentDateTime, setCurrentDateTime] = useState(new Date());

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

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
    { id: "dashboard", name: "Dashboard", icon: "📊" },
    { id: "patients", name: "Patients", icon: "👥" },
    { id: "doctors", name: "Doctors", icon: "👨‍⚕️" },
    { id: "appointments", name: "Appointments", icon: "📅" },
    { id: "reports", name: "Reports", icon: "📋" },
  ];

  // Format date and time
  const formattedDate = currentDateTime.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const formattedTime = currentDateTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Top Menu Bar */}
      <div className="fixed top-0 left-0 right-0 bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 text-white shadow-2xl z-50">
        {/* Top Bar with Logo and User Info */}
        <div className="border-b border-gray-700">
          <div className="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-xl flex items-center justify-center text-2xl shadow-lg">
                🏥
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                  Hospital Management System
                </h1>
                <p className="text-xs text-gray-400">Complete Healthcare Solution</p>
              </div>
            </div>

            {/* Date/Time and User */}
            <div className="flex items-center gap-4">
              <div className="hidden md:block text-right">
                <p className="text-xs text-gray-400">{formattedDate}</p>
                <p className="text-sm font-mono text-cyan-400">{formattedTime}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full flex items-center justify-center text-white shadow-md">
                  {userName ? userName.charAt(0).toUpperCase() : "U"}
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-semibold text-white">{userName || "User"}</p>
                  <p className="text-xs text-green-400">● Online</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Menu Items */}
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-wrap gap-1">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveMenu(item.id)}
                className={`px-6 py-3 rounded-t-lg transition-all duration-300 flex items-center gap-2 font-medium ${
                  activeMenu === item.id
                    ? "bg-white text-gray-900 shadow-lg"
                    : "text-gray-300 hover:bg-gray-700 hover:text-white"
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                <span>{item.name}</span>
                {activeMenu === item.id && (
                  <span className="ml-1 w-1 h-1 bg-blue-500 rounded-full"></span>
                )}
              </button>
            ))}
            
            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="ml-auto px-6 py-3 rounded-t-lg transition-all duration-300 flex items-center gap-2 font-medium text-red-300 hover:bg-red-600 hover:text-white"
            >
              <span className="text-xl">🚪</span>
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Page Content */}
      <div className="pt-32">
        <div className="max-w-7xl mx-auto px-6 py-6">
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
    pendingAppointments: 0,
    cancelledAppointments: 0,
    todayAppointments: 0
  });
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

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

      // Calculate today's appointments
      const today = new Date().toDateString();
      const todayApps = appointments.filter(a => 
        new Date(a.appointmentdate).toDateString() === today
      );

      setStats({
        totalPatients: patients.length || 0,
        totalDoctors: doctors.length || 0,
        totalAppointments: appointments.length || 0,
        completedAppointments: appointments.filter(a => a.status === "Completed").length || 0,
        pendingAppointments: appointments.filter(a => a.status === "Scheduled").length || 0,
        cancelledAppointments: appointments.filter(a => a.status === "Cancelled").length || 0,
        todayAppointments: todayApps.length || 0
      });
      setRecentAppointments(appointments.slice(0, 6));
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const statCards = [
    { title: "Total Patients", value: stats.totalPatients, icon: "👥", color: "from-blue-500 to-blue-600", bgColor: "bg-blue-50", textColor: "text-blue-600" },
    { title: "Total Doctors", value: stats.totalDoctors, icon: "👨‍⚕️", color: "from-purple-500 to-purple-600", bgColor: "bg-purple-50", textColor: "text-purple-600" },
    { title: "Total Appointments", value: stats.totalAppointments, icon: "📅", color: "from-orange-500 to-orange-600", bgColor: "bg-orange-50", textColor: "text-orange-600" },
    { title: "Today's Appointments", value: stats.todayAppointments, icon: "⭐", color: "from-cyan-500 to-cyan-600", bgColor: "bg-cyan-50", textColor: "text-cyan-600" },
    { title: "Completed", value: stats.completedAppointments, icon: "✅", color: "from-green-500 to-green-600", bgColor: "bg-green-50", textColor: "text-green-600" },
    { title: "Pending", value: stats.pendingAppointments, icon: "⏳", color: "from-yellow-500 to-yellow-600", bgColor: "bg-yellow-50", textColor: "text-yellow-600" },
    { title: "Cancelled", value: stats.cancelledAppointments, icon: "❌", color: "from-red-500 to-red-600", bgColor: "bg-red-50", textColor: "text-red-600" },
  ];

  // Get greeting based on time of day
  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex justify-between items-start flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-5xl">👋</span>
              <div>
                <h2 className="text-3xl font-bold">{getGreeting()}!</h2>
                <p className="text-blue-100 mt-1">Welcome back to your dashboard</p>
              </div>
            </div>
            <div className="mt-4">
              <p className="text-blue-100">Here's what's happening with your hospital today.</p>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 text-center min-w-[200px]">
            <div className="flex items-center gap-3 justify-center">
              <span className="text-3xl">📅</span>
              <div>
                <p className="text-2xl font-bold">{currentTime.toLocaleDateString()}</p>
                <p className="text-xl font-mono">{currentTime.toLocaleTimeString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {statCards.map((card, index) => (
          <div
            key={index}
            className={`${card.bgColor} rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 border border-gray-100`}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-5xl">{card.icon}</span>
              <div className={`text-right`}>
                <p className={`text-3xl font-bold ${card.textColor}`}>{card.value}</p>
              </div>
            </div>
            <h3 className="text-gray-700 font-semibold text-lg">{card.title}</h3>
            <div className={`mt-3 h-1 w-full bg-gradient-to-r ${card.color} rounded-full`}></div>
          </div>
        ))}
      </div>

      {/* Recent Appointments Table */}
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-6 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-xl font-semibold text-white flex items-center gap-2">
                <span>📋</span>
                Recent Appointments
              </h3>
              <p className="text-gray-400 text-sm mt-1">Latest 6 appointments</p>
            </div>
            <div className="text-white/70 text-sm">
              <span>🔄 Last updated: {new Date().toLocaleTimeString()}</span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Patient</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Doctor</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Specialization</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Time</th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {recentAppointments.map((appointment, idx) => (
                <tr key={idx} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">👤</span>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {appointment.firstname} {appointment.lastname}
                        </p>
                      </div>
                    </div>
                   </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">👨‍⚕️</span>
                      <p className="text-sm text-gray-700">{appointment.doctorname || "N/A"}</p>
                    </div>
                   </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs">
                      {appointment.specialization || "General"}
                    </span>
                   </td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {new Date(appointment.appointmentdate).toLocaleDateString()}
                   </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-mono text-gray-700">
                      {formatTime(appointment.appointmentdate)}
                    </span>
                   </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                      appointment.status === "Completed" ? "bg-green-100 text-green-800" :
                      appointment.status === "Scheduled" ? "bg-blue-100 text-blue-800" :
                      "bg-red-100 text-red-800"
                    }`}>
                      {appointment.status === "Completed" ? "✅ Completed" :
                       appointment.status === "Scheduled" ? "⏳ Scheduled" :
                       "❌ Cancelled"}
                    </span>
                   </td>
                </tr>
              ))}
              {recentAppointments.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                    <span className="text-6xl">📭</span>
                    <p className="mt-2">No appointments found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Stats Footer */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center gap-3">
            <span className="text-4xl">✅</span>
            <div>
              <p className="text-sm opacity-90">Completion Rate</p>
              <p className="text-2xl font-bold">
                {stats.totalAppointments > 0 
                  ? Math.round((stats.completedAppointments / stats.totalAppointments) * 100) 
                  : 0}%
              </p>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center gap-3">
            <span className="text-4xl">👥</span>
            <div>
              <p className="text-sm opacity-90">Patients per Doctor</p>
              <p className="text-2xl font-bold">
                {stats.totalDoctors > 0 
                  ? Math.round(stats.totalPatients / stats.totalDoctors) 
                  : 0}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center gap-3">
            <span className="text-4xl">📊</span>
            <div>
              <p className="text-sm opacity-90">Monthly Average</p>
              <p className="text-2xl font-bold">
                {Math.round(stats.totalAppointments / 12) || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out;
        }
      `}</style>
    </div>
  );
}

export default Dashboard;