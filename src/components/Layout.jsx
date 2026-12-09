import Navbar from "./Navbar";
import Footer from "./Footer";

export default function Layout({ children, narrow = false, bare = false }) {
  return (
    <>
      <Navbar />
      {bare ? children : <main className={`page ${narrow ? "page-narrow" : ""}`}>{children}</main>}
      <Footer />
    </>
  );
}
