import { Image } from '@imagekit/next';
import { ComponentProps } from 'react';

interface ImageKitImageProps extends Omit<ComponentProps<'img'>, 'src' | 'width' | 'height' | 'alt'> {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export default function ImageKitImage({ src, width, height, alt, className, ...props }: ImageKitImageProps) {
  return (
    <Image
      urlEndpoint={process.env.IMAGEKIT_KEY as string}
      src={src}
      width={width}
      height={height}
      alt={alt}
      className={className}
      loading="eager"
      {...props}
    />
  )
}