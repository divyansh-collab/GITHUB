import { Link } from "react-router-dom";
import Navbar from "./Navbar";

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="page-shell">
        <div className="card empty-state">
          <h1 style={{ fontSize: "2rem" }}>404</h1>
          <p>The page you are looking for does not exist or has been moved.</p>
          <Link to="/" className="btn btn-primary">
            Back to Dashboard
          </Link>
        </div>
      </main>
    </>
  );
}
