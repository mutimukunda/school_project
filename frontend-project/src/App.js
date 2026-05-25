import { useState } from "react";
import Login_form from "./Login_form";
import Create_account from "./Create_account";
import Dashboard from "./component/Dashboard";

function App() {

  const [page, showpage] = useState("Login_form");

  return (
    <div className="min-h-screen bg-slate-100">

      {/* FIXED NAVBAR */}
      {page !== "Dashboard" && (

        <div className="fixed top-0 left-0 w-full z-50 bg-slate-900 text-white shadow-lg">

          <div className="max-w-7xl mx-auto flex justify-between items-center px-8 py-4">

            {/* LOGO */}
            <h1 className="text-3xl font-bold text-cyan-400">
              School System
            </h1>

            {/* MENUS */}
            <div className="flex gap-4">

              <button
                onClick={() => showpage("Login_form")}
                className={`px-5 py-2 rounded-lg transition duration-300 ${
                  page === "Login_form"
                    ? "bg-cyan-400 text-black"
                    : "bg-slate-800 hover:bg-cyan-400 hover:text-black"
                }`}
              >
                Login
              </button>

              <button
                onClick={() => showpage("Create_account")}
                className={`px-5 py-2 rounded-lg transition duration-300 ${
                  page === "Create_account"
                    ? "bg-cyan-400 text-black"
                    : "bg-slate-800 hover:bg-cyan-400 hover:text-black"
                }`}
              >
                Create Account
              </button>

            </div>

          </div>

        </div>
      )}

      {/* PAGE CONTENT */}
      <div className="pt-24">

        {page === "Login_form" && (
          <div className="flex items-center justify-center min-h-screen">
            <Login_form showpage={showpage} />
          </div>
        )}

        {page === "Create_account" && (
          <div className="flex items-center justify-center min-h-screen">
            <Create_account showpage={showpage} />
          </div>
        )}

        {page === "Dashboard" && (
          <Dashboard showpage={showpage} />
        )}

      </div>

    </div>
  );
}

export default App;