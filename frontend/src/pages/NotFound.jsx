import { Link } from "react-router-dom";

export default function NotFound({ forbidden = false }) {
  return (
    <div className="grid min-h-[60vh] place-items-center text-center">
      <div>
        <p className="text-[64px] font-extrabold leading-none tracking-tight text-brand">{forbidden ? "403" : "404"}</p>
        <h1 className="mt-3 text-h2 font-semibold">{forbidden ? "Akses ditolak" : "Halaman tidak ditemukan"}</h1>
        <p className="mt-1 text-fg-2">{forbidden ? "Halaman ini hanya untuk administrator." : "Mungkin sudah dihapus, atau tautannya salah."}</p>
        <Link to="/" className="mt-6 inline-flex h-10 items-center rounded-full border border-line bg-surface px-5 font-semibold hover:bg-hover">
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
