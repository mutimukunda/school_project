const express = require("express");
const cors = require("cors");
const session = require("express-session");
const bcrypt = require("bcrypt");
const mysql = require("mysql2/promise");

const app = express();

/* ================= DATABASE CONNECTION ================= */
const dbConfig = {
  host: "localhost",
  user: "root",
  password: "",
  database: "hms",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

const db = mysql.createPool(dbConfig);

async function testDatabaseConnection() {
  try {
    const connection = await db.getConnection();
    console.log("✅ Database connected successfully!");
    connection.release();
  } catch (err) {
    console.error("❌ Database connection failed:", err.message);
    process.exit(1);
  }
}

/* ================= MIDDLEWARE ================= */
app.use(
  cors({
    origin: ["http://localhost:3000", "http://localhost:5173"],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: "mysessionsecret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false,
      httpOnly: true,
      maxAge: 1000 * 60 * 60,
    },
  })
);

/* ================= AUTH ROUTES ================= */
app.post("/api/register", async (req, res) => {
  const { username, password } = req.body;
  try {
    const hash = await bcrypt.hash(password, 10);
    await db.execute("INSERT INTO Users (username, password) VALUES (?, ?)", [username, hash]);
    res.json({ success: true, message: "User created successfully" });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ success: false, message: "Register error" });
  }
});

app.post("/api/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const [rows] = await db.execute("SELECT * FROM Users WHERE username=?", [username]);
    if (rows.length === 0) return res.status(401).json({ success: false, message: "User not found" });
    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ success: false, message: "Wrong password" });
    req.session.user = { id: user.id, username: user.username };
    res.json({ success: true, message: "Login successful", user: req.session.user });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

app.post("/api/logout", (req, res) => {
  req.session.destroy();
  res.json({ success: true, message: "Logged out" });
});

app.get("/api/session", (req, res) => {
  if (req.session.user) {
    res.json({ loggedIn: true, user: req.session.user });
  } else {
    res.json({ loggedIn: false });
  }
});

/* ================= PATIENTS ROUTES ================= */
app.post("/api/patients", async (req, res) => {
  try {
    const { firstname, lastname, gender, telephone, address, registrationdate } = req.body;
    const [result] = await db.execute(
      "INSERT INTO patient (firstname, lastname, gender, telephone, address, registrationdate) VALUES (?, ?, ?, ?, ?, ?)",
      [firstname, lastname, gender, telephone, address, registrationdate || new Date()]
    );
    res.json({ success: true, message: "Patient created", id: result.insertId });
  } catch (err) {
    console.error("Create patient error:", err);
    res.status(500).json({ success: false, message: "Error creating patient" });
  }
});

app.get("/api/patients", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM patient ORDER BY patientid DESC");
    const transformedRows = rows.map(row => ({
      id: row.patientid,
      firstname: row.firstname,
      lastname: row.lastname,
      gender: row.gender,
      telephone: row.telephone,
      address: row.address,
      registrationdate: row.registrationdate
    }));
    res.json(transformedRows);
  } catch (err) {
    console.error("Get patients error:", err);
    res.status(500).json({ success: false, message: "Error fetching patients" });
  }
});

app.get("/api/patients/:id", async (req, res) => {
  try {
    const [rows] = await db.execute("SELECT * FROM patient WHERE patientid=?", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: "Patient not found" });
    const row = rows[0];
    res.json({
      id: row.patientid,
      firstname: row.firstname,
      lastname: row.lastname,
      gender: row.gender,
      telephone: row.telephone,
      address: row.address,
      registrationdate: row.registrationdate
    });
  } catch (err) {
    console.error("Get patient error:", err);
    res.status(500).json({ success: false, message: "Error fetching patient" });
  }
});

app.put("/api/patients/:id", async (req, res) => {
  try {
    const { firstname, lastname, gender, telephone, address, registrationdate } = req.body;
    await db.execute(
      "UPDATE patient SET firstname=?, lastname=?, gender=?, telephone=?, address=?, registrationdate=? WHERE patientid=?",
      [firstname, lastname, gender, telephone, address, registrationdate, req.params.id]
    );
    res.json({ success: true, message: "Patient updated" });
  } catch (err) {
    console.error("Update patient error:", err);
    res.status(500).json({ success: false, message: "Error updating patient" });
  }
});

app.delete("/api/patients/:id", async (req, res) => {
  try {
    await db.execute("DELETE FROM patient WHERE patientid=?", [req.params.id]);
    res.json({ success: true, message: "Patient deleted" });
  } catch (err) {
    console.error("Delete patient error:", err);
    res.status(500).json({ success: false, message: "Error deleting patient" });
  }
});

/* ================= DOCTORS ROUTES ================= */
app.get("/api/doctors", async (req, res) => {
  try {
    console.log("✅ GET /api/doctors called");
    const [rows] = await db.query("SELECT * FROM doctor ORDER BY doctorcode");
    console.log(`✅ Found ${rows.length} doctors`);
    res.json(rows);
  } catch (err) {
    console.error("❌ Error in GET /api/doctors:", err);
    res.status(500).json({ success: false, message: "Error fetching doctors", error: err.message });
  }
});

app.post("/api/doctors", async (req, res) => {
  try {
    const { doctorcode, doctorname, specialization, telephone, email, hiredate } = req.body;
    console.log("✅ POST /api/doctors called with:", req.body);
    
    const [existing] = await db.execute("SELECT doctorcode FROM doctor WHERE doctorcode = ?", [doctorcode]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: "Doctor code already exists" });
    }
    
    const [result] = await db.execute(
      "INSERT INTO doctor (doctorcode, doctorname, specialization, telephone, email, hiredate) VALUES (?, ?, ?, ?, ?, ?)",
      [doctorcode, doctorname, specialization, telephone, email, hiredate || new Date()]
    );
    
    res.json({ success: true, message: "Doctor created successfully", id: result.insertId });
  } catch (err) {
    console.error("❌ Error in POST /api/doctors:", err);
    res.status(500).json({ success: false, message: "Error creating doctor", error: err.message });
  }
});

app.get("/api/doctors/:code", async (req, res) => {
  try {
    const [rows] = await db.execute("SELECT * FROM doctor WHERE doctorcode = ?", [req.params.code]);
    if (rows.length === 0) return res.status(404).json({ message: "Doctor not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error("❌ Error in GET /api/doctors/:code:", err);
    res.status(500).json({ success: false, message: "Error fetching doctor" });
  }
});

app.put("/api/doctors/:code", async (req, res) => {
  try {
    const { doctorname, specialization, telephone, email, hiredate } = req.body;
    const [result] = await db.execute(
      "UPDATE doctor SET doctorname=?, specialization=?, telephone=?, email=?, hiredate=? WHERE doctorcode=?",
      [doctorname, specialization, telephone, email, hiredate, req.params.code]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: "Doctor not found" });
    res.json({ success: true, message: "Doctor updated successfully" });
  } catch (err) {
    console.error("❌ Error in PUT /api/doctors/:code:", err);
    res.status(500).json({ success: false, message: "Error updating doctor" });
  }
});

app.delete("/api/doctors/:code", async (req, res) => {
  try {
    const [result] = await db.execute("DELETE FROM doctor WHERE doctorcode=?", [req.params.code]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: "Doctor not found" });
    res.json({ success: true, message: "Doctor deleted successfully" });
  } catch (err) {
    console.error("❌ Error in DELETE /api/doctors/:code:", err);
    res.status(500).json({ success: false, message: "Error deleting doctor" });
  }
});

/* ================= APPOINTMENTS ROUTES ================= */

/* CREATE APPOINTMENT */
app.post("/api/appointments", async (req, res) => {
  try {
    const {
      patientid,
      doctorcode,
      appointmentdate,
      diagnosis,
      treatment,
      status,
    } = req.body;

    console.log("Creating appointment:", req.body);

    if (!patientid || !doctorcode || !appointmentdate) {
      return res.status(400).json({ 
        success: false, 
        message: "Patient ID, doctor code, and appointment date are required" 
      });
    }

    const [result] = await db.execute(
      `INSERT INTO appointment 
      (patientid, doctorcode, appointmentdate, diagnosis, treatment, status)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        patientid,
        doctorcode,
        appointmentdate,
        diagnosis || "",
        treatment || "",
        status || "Scheduled"
      ]
    );

    res.json({ 
      success: true, 
      id: result.insertId, 
      message: "Appointment created successfully" 
    });
  } catch (err) {
    console.error("Create appointment error:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error creating appointment",
      error: err.message 
    });
  }
});

/* GET ALL APPOINTMENTS with patient and doctor names */
app.get("/api/appointments", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        a.appointmentid,
        a.patientid,
        a.doctorcode,
        a.appointmentdate,
        a.diagnosis,
        a.treatment,
        a.status,
        p.firstname,
        p.lastname,
        d.doctorname
      FROM appointment a
      LEFT JOIN patient p ON a.patientid = p.patientid
      LEFT JOIN doctor d ON a.doctorcode = d.doctorcode
      ORDER BY a.appointmentdate DESC
    `);
    
    res.json(rows);
  } catch (err) {
    console.error("Get appointments error:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error fetching appointments",
      error: err.message 
    });
  }
});

/* GET SINGLE APPOINTMENT */
app.get("/api/appointments/:id", async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT 
        a.*,
        p.firstname,
        p.lastname,
        d.doctorname
      FROM appointment a
      LEFT JOIN patient p ON a.patientid = p.patientid
      LEFT JOIN doctor d ON a.doctorcode = d.doctorcode
      WHERE a.appointmentid = ?`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error("Get appointment error:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error fetching appointment" 
    });
  }
});

/* UPDATE APPOINTMENT */
app.put("/api/appointments/:id", async (req, res) => {
  try {
    const {
      patientid,
      doctorcode,
      appointmentdate,
      diagnosis,
      treatment,
      status,
    } = req.body;

    const [result] = await db.execute(
      `UPDATE appointment SET
        patientid = ?,
        doctorcode = ?,
        appointmentdate = ?,
        diagnosis = ?,
        treatment = ?,
        status = ?
      WHERE appointmentid = ?`,
      [
        patientid,
        doctorcode,
        appointmentdate,
        diagnosis,
        treatment,
        status,
        req.params.id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Appointment not found" 
      });
    }

    res.json({ 
      success: true, 
      message: "Appointment updated successfully" 
    });
  } catch (err) {
    console.error("Update appointment error:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error updating appointment" 
    });
  }
});

/* DELETE APPOINTMENT */
app.delete("/api/appointments/:id", async (req, res) => {
  try {
    const [result] = await db.execute(
      "DELETE FROM appointment WHERE appointmentid = ?",
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Appointment not found" 
      });
    }

    res.json({ 
      success: true, 
      message: "Appointment deleted successfully" 
    });
  } catch (err) {
    console.error("Delete appointment error:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error deleting appointment" 
    });
  }
});

/* GET APPOINTMENTS BY PATIENT */
app.get("/api/appointments/patient/:patientid", async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT 
        a.*,
        d.doctorname
      FROM appointment a
      LEFT JOIN doctor d ON a.doctorcode = d.doctorcode
      WHERE a.patientid = ?
      ORDER BY a.appointmentdate DESC`,
      [req.params.patientid]
    );
    
    res.json(rows);
  } catch (err) {
    console.error("Get patient appointments error:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error fetching appointments" 
    });
  }
});

/* GET APPOINTMENTS BY DOCTOR */
app.get("/api/appointments/doctor/:doctorcode", async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT 
        a.*,
        p.firstname,
        p.lastname
      FROM appointment a
      LEFT JOIN patient p ON a.patientid = p.patientid
      WHERE a.doctorcode = ?
      ORDER BY a.appointmentdate DESC`,
      [req.params.doctorcode]
    );
    
    res.json(rows);
  } catch (err) {
    console.error("Get doctor appointments error:", err);
    res.status(500).json({ 
      success: false, 
      message: "Error fetching appointments" 
    });
  }
});



/* ================= COMPLETE REPORTS SYSTEM ================= */

// 1. APPOINTMENT HISTORY REPORT
app.get("/api/reports/appointment-history", async (req, res) => {
  try {
    const { startDate, endDate, patientId, doctorCode, status } = req.query;
    
    let query = `
      SELECT 
        a.appointmentid,
        CONCAT(p.firstname, ' ', p.lastname) AS patient_name,
        p.telephone AS patient_phone,
        d.doctorname AS doctor_name,
        d.specialization,
        DATE_FORMAT(a.appointmentdate, '%Y-%m-%d %H:%i:%s') AS appointment_date,
        a.diagnosis,
        a.treatment,
        a.status,
        CASE 
          WHEN a.status = 'Scheduled' THEN 'Upcoming'
          WHEN a.status = 'Completed' THEN 'Done'
          WHEN a.status = 'Cancelled' THEN 'Cancelled'
          ELSE a.status
        END AS status_display
      FROM appointment a
      LEFT JOIN patient p ON a.patientid = p.patientid
      LEFT JOIN doctor d ON a.doctorcode = d.doctorcode
      WHERE 1=1
    `;
    
    const params = [];
    
    if (startDate) {
      query += ` AND DATE(a.appointmentdate) >= ?`;
      params.push(startDate);
    }
    if (endDate) {
      query += ` AND DATE(a.appointmentdate) <= ?`;
      params.push(endDate);
    }
    if (patientId) {
      query += ` AND a.patientid = ?`;
      params.push(patientId);
    }
    if (doctorCode) {
      query += ` AND a.doctorcode = ?`;
      params.push(doctorCode);
    }
    if (status && status !== 'All') {
      query += ` AND a.status = ?`;
      params.push(status);
    }
    
    query += ` ORDER BY a.appointmentdate DESC`;
    
    const [rows] = await db.query(query, params);
    
    res.json({
      success: true,
      report_type: "Appointment History",
      data: rows,
      total: rows.length,
      generated_date: new Date().toISOString(),
      filters: { startDate, endDate, patientId, doctorCode, status }
    });
  } catch (err) {
    console.error("Appointment history error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 2. DOCTORS LIST REPORT
app.get("/api/reports/doctors-list", async (req, res) => {
  try {
    const [doctors] = await db.query(`
      SELECT 
        d.doctorcode AS doctor_code,
        d.doctorname AS doctor_name,
        d.specialization,
        d.telephone,
        d.email,
        DATE_FORMAT(d.hiredate, '%Y-%m-%d') AS hire_date,
        COUNT(a.appointmentid) AS total_appointments,
        COUNT(CASE WHEN a.status = 'Completed' THEN 1 END) AS completed_appointments,
        COUNT(CASE WHEN a.status = 'Scheduled' THEN 1 END) AS scheduled_appointments
      FROM doctor d
      LEFT JOIN appointment a ON d.doctorcode = a.doctorcode
      GROUP BY d.doctorcode
      ORDER BY d.doctorname
    `);
    
    res.json({
      success: true,
      report_type: "Doctors List",
      data: doctors,
      total: doctors.length,
      generated_date: new Date().toISOString()
    });
  } catch (err) {
    console.error("Doctors list error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 3. PATIENTS LIST REPORT
app.get("/api/reports/patients-list", async (req, res) => {
  try {
    const [patients] = await db.query(`
      SELECT 
        p.patientid AS patient_id,
        CONCAT(p.firstname, ' ', p.lastname) AS patient_name,
        p.gender,
        p.telephone,
        p.address,
        DATE_FORMAT(p.registrationdate, '%Y-%m-%d') AS registration_date,
        COUNT(a.appointmentid) AS total_appointments,
        COUNT(CASE WHEN a.status = 'Completed' THEN 1 END) AS completed_appointments,
        MAX(a.appointmentdate) AS last_visit
      FROM patient p
      LEFT JOIN appointment a ON p.patientid = a.patientid
      GROUP BY p.patientid
      ORDER BY p.lastname, p.firstname
    `);
    
    res.json({
      success: true,
      report_type: "Patients List",
      data: patients,
      total: patients.length,
      generated_date: new Date().toISOString()
    });
  } catch (err) {
    console.error("Patients list error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 4. TREATMENT SUMMARY REPORT
app.get("/api/reports/treatment-summary", async (req, res) => {
  try {
    const [treatmentSummary] = await db.query(`
      SELECT 
        a.diagnosis,
        a.treatment,
        COUNT(*) AS total_cases,
        COUNT(CASE WHEN a.status = 'Completed' THEN 1 END) AS completed_cases,
        COUNT(CASE WHEN a.status = 'Scheduled' THEN 1 END) AS pending_cases,
        COUNT(DISTINCT a.patientid) AS unique_patients,
        COUNT(DISTINCT a.doctorcode) AS doctors_involved
      FROM appointment a
      WHERE a.diagnosis IS NOT NULL AND a.diagnosis != ''
      GROUP BY a.diagnosis, a.treatment
      ORDER BY total_cases DESC
    `);
    
    // Get top diagnosis
    const [topDiagnosis] = await db.query(`
      SELECT 
        diagnosis,
        COUNT(*) AS frequency
      FROM appointment
      WHERE diagnosis IS NOT NULL AND diagnosis != ''
      GROUP BY diagnosis
      ORDER BY frequency DESC
      LIMIT 10
    `);
    
    // Get monthly treatment trends
    const [monthlyTrends] = await db.query(`
      SELECT 
        DATE_FORMAT(appointmentdate, '%Y-%m') AS month,
        COUNT(*) AS total,
        COUNT(CASE WHEN treatment IS NOT NULL AND treatment != '' THEN 1 END) AS with_treatment
      FROM appointment
      WHERE appointmentdate >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY DATE_FORMAT(appointmentdate, '%Y-%m')
      ORDER BY month DESC
    `);
    
    res.json({
      success: true,
      report_type: "Treatment Summary",
      data: {
        treatment_details: treatmentSummary,
        top_diagnosis: topDiagnosis,
        monthly_trends: monthlyTrends,
        total_treatment_cases: treatmentSummary.length
      },
      generated_date: new Date().toISOString()
    });
  } catch (err) {
    console.error("Treatment summary error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 5. EXPORT ANY REPORT TO CSV
app.post("/api/reports/export", async (req, res) => {
  try {
    const { reportType, data, filename } = req.body;
    
    if (!data || data.length === 0) {
      return res.status(400).json({ success: false, message: "No data to export" });
    }
    
    // Get headers from first object
    const headers = Object.keys(data[0]);
    
    // Convert data to CSV
    const csvRows = [];
    csvRows.push(headers.join(","));
    
    for (const row of data) {
      const values = headers.map(header => {
        const value = row[header] || "";
        // Escape quotes and wrap in quotes if contains comma
        const escaped = String(value).replace(/"/g, '""');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(","));
    }
    
    const csvContent = csvRows.join("\n");
    
    res.json({
      success: true,
      csv: csvContent,
      filename: `${filename}_${new Date().toISOString().split('T')[0]}.csv`
    });
  } catch (err) {
    console.error("Export error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});
/* ================= HEALTH CHECK ================= */
app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

app.get("/", (req, res) => {
  res.send("Hospital Management System API Running...");
});

/* ================= ERROR HANDLING (MUST BE LAST) ================= */
// 404 handler - MUST be after all routes
app.use((req, res) => {
  console.log(`❌ 404 - Route not found: ${req.method} ${req.url}`);
  res.status(404).json({ error: "Route not found" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("❌ Global error:", err);
  res.status(500).json({ error: "Internal server error" });
});

/* ================= START SERVER ================= */
const PORT = process.env.PORT || 5000;

async function startServer() {
  await testDatabaseConnection();
  
  console.log("\n✅ Available endpoints:");
  console.log("  - GET  /api/patients");
  console.log("  - POST /api/patients");
  console.log("  - GET  /api/doctors");
  console.log("  - POST /api/doctors");
  console.log("  - GET  /api/appointments");
  console.log("  - POST /api/appointments");
  console.log("  - GET  /health");
  console.log("  - GET  /");
  
  app.listen(PORT, () => {
    console.log(`\n🚀 Server running on port ${PORT}`);
    console.log(`📍 API available at http://localhost:${PORT}`);
    console.log(`📍 Test doctors: http://localhost:${PORT}/api/doctors\n`);
  });
}

startServer().catch(console.error);