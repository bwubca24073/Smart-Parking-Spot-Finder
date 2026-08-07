import { Link } from "react-router-dom";

function NotFound() {

  return (

    <div
      style={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: "#0f172a",
        color: "white",
        textAlign: "center",
      }}
    >

      <h1
        style={{
          fontSize: "100px",
          margin: 0,
        }}
      >
        404
      </h1>

      <h2>Oops! Page Not Found</h2>

      <p>
        The page you're looking for doesn't exist.
      </p>

      <Link to="/">
        <button
          style={{
            marginTop: "20px",
            padding: "12px 30px",
            border: "none",
            borderRadius: "10px",
            background: "#2563eb",
            color: "white",
            cursor: "pointer",
            fontSize: "16px",
          }}
        >
          🏠 Go Home
        </button>
      </Link>

    </div>

  );

}

export default NotFound;