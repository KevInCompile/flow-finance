import Head from "@/app/components/Head/Head";
import Gift from "@/../public/404.gif";
import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <Head />
      <div className="flex min-h-[70vh] w-full items-center justify-center px-4 py-10">
        <div className="flex w-full max-w-[500px] flex-col items-center gap-5 rounded-[12px] border border-border bg-card p-5 text-center">
          <Image
            src={Gift}
            alt="Página no encontrada en Ghost Finance"
            className="rounded-container"
            priority
          />
          <div className="font-semibold text-foreground">
            <span className="text-brand-bright">Vaya! </span>
            <span>parece que estas perdido. </span>
          </div>
          <Link
            className="rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90"
            href="/"
          >
            Vuelve aquí
          </Link>
        </div>
      </div>
    </>
  );
}
