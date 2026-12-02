import { assetUrl } from './assets';
import './brand.css';

type Props = {
  className?: string;
  sizes: string;
  loading?: 'eager' | 'lazy';
  variant?: 'standard' | 'navigation';
};

const artwork = {
  standard: { name: 'akshaj-wordmark', width: 704, height: 198 },
  navigation: { name: 'akshaj-nav-wordmark', width: 700, height: 192 },
};

export default function Wordmark({ className = '', sizes, loading = 'eager', variant = 'standard' }: Props) {
  const { name, width, height } = artwork[variant];
  const small = assetUrl(`brand/${name}-${width / 2}.webp`);
  const large = assetUrl(`brand/${name}-${width}.webp`);
  return <img className={`wordmark ${className}`} src={small} srcSet={`${small} ${width / 2}w, ${large} ${width}w`}
    sizes={sizes} width={width} height={height} alt="" decoding="async" loading={loading} />;
}
