"use client";

import {
  BrandLoader,
  type BrandLoaderVariant,
  type BrandNameSize,
} from "@/components/shared/brand-name";
import {
  LOADER_MESSAGES,
  type LoaderMessageConfig,
  type LoaderMessageKey,
} from "@/data/loader-message";

export interface SkeletonProps {
  loaderKey?: LoaderMessageKey;
  variant?: BrandLoaderVariant;
  size?: BrandNameSize;
  message?: string;
  subtitle?: string;
  showLogo?: boolean;
  className?: string;
}

function Skeleton({
  loaderKey = "default",
  variant = "section",
  size,
  message,
  subtitle,
  showLogo = true,
  className,
}: SkeletonProps) {
  const preset: LoaderMessageConfig = LOADER_MESSAGES[loaderKey];

  return (
    <BrandLoader
      variant={variant}
      size={size}
      message={message ?? preset.message}
      subtitle={subtitle ?? preset.subtitle}
      showLogo={showLogo}
      className={className}
    />
  );
}

export { Skeleton };