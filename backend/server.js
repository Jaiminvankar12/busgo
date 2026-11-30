const PORT = process.env.PORT || 5000;

// Single listen call, bound to 0.0.0.0 for Render
const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`BusGo backend running on port ${PORT}`);
});

// Optional: Add a friendly error message if the port is taken
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`\n❌ Port ${PORT} is already in use.`);
    process.exit(1);
  } else {
    console.error(err);
    process.exit(1);
  }
});