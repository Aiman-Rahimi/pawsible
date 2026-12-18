import Image from "next/image";

export default function AuthArt({ src, caption }: { src: string; caption: string }) {
  return (
    <div className="auth-art">
      <Image src={src} alt="" fill sizes="50vw" priority />
      <p style={{ position: "absolute", left: 24, bottom: 24, right: 24, background: "#fff", borderRadius: 14, padding: "14px 16px", maxWidth: 420, fontWeight: 600 }}>{caption}</p>
    </div>
  );
}
