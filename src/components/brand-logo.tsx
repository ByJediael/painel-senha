import Image from "next/image";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  /** Altura em px; largura proporcional */
  height?: number;
};

export function BrandLogo({ className, height = 36 }: BrandLogoProps) {
  return (
    <Image
      src="/logo-cci.png"
      alt="CCI"
      width={160}
      height={56}
      className={cn("w-auto max-w-[min(100%,200px)] object-contain object-left", className)}
      style={{ height: `${height}px`, width: "auto" }}
      priority
    />
  );
}
