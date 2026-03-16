import React, { useState, useEffect } from "react";

const HeavyDataComponent = () => {
  const [emails, setEmails] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // 1. Fetch data from your Spring Boot Endpoint
    fetch("http://localhost:9191/view-db")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Network response was not ok");
        }
        return response.json();
      })
      .then((data) => {
        console.log("Emails loaded:", data);
        setEmails(data); // Store the list of emails
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching data:", err);
        setError("Could not load emails. Is the backend running?");
        setIsLoading(false);
      });
  }, []);

  if (isLoading) return <div style={styles.loading}>Loading Emails... 🔄</div>;
  if (error) return <div style={styles.error}>❌ {error}</div>;

  return (
    <div style={styles.container}>
      <h2>📧 Inbox Dashboard ({emails.length})</h2>

      {/* Table to display the data */}
      <table style={styles.table}>
        <thead>
          <tr style={styles.headerRow}>
            <th style={styles.th}>ID</th>
            <th style={styles.th}>Status</th>
            <th style={styles.th}>Sender</th>
            <th style={styles.th}>Subject</th>
            <th style={styles.th}>Date</th>
          </tr>
        </thead>
        <tbody>
          {emails.map((email) => (
            <tr key={email.id} style={styles.row}>
              <td style={styles.td}>{email.id}</td>
              <td style={styles.td}>
                <span
                  style={email.status === "Read" ? styles.read : styles.unread}
                >
                  {email.status || "Unread"}
                </span>
              </td>
              <td style={styles.td}>{email.sender}</td>
              <td style={styles.td}>{email.subject}</td>
              <td style={styles.td}>{email.sendDate}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <button
        style={styles.refreshBtn}
        onClick={() => window.location.reload()}
      >
        Refresh Inbox
      </button>
    </div>
  );
};

// Simple CSS Styles
const styles = {
  container: {
    fontFamily: "Arial, sans-serif",
    padding: "20px",
    maxWidth: "1000px",
    margin: "0 auto",
  },
  loading: {
    textAlign: "center",
    fontSize: "20px",
    marginTop: "50px",
    color: "#555",
  },
  error: { textAlign: "center", color: "red", marginTop: "20px" },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    marginTop: "20px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
  },
  headerRow: { backgroundColor: "#007bff", color: "white" },
  th: { padding: "12px", textAlign: "left", borderBottom: "2px solid #ddd" },
  td: { padding: "10px", borderBottom: "1px solid #eee", color: "#333" },
  row: { backgroundColor: "#fff" },
  refreshBtn: {
    marginTop: "20px",
    padding: "10px 20px",
    backgroundColor: "#28a745",
    color: "white",
    border: "none",
    cursor: "pointer",
    borderRadius: "5px",
    fontSize: "16px",
  },
  read: {
    backgroundColor: "#e2e6ea",
    color: "#666",
    padding: "4px 8px",
    borderRadius: "12px",
    fontSize: "0.85em",
  },
  unread: {
    backgroundColor: "#d4edda",
    color: "#155724",
    padding: "4px 8px",
    borderRadius: "12px",
    fontSize: "0.85em",
    fontWeight: "bold",
  },
};

export default HeavyDataComponent;
