import { assetUrl } from './assets';
import './brand.css';

type Props = {
  className?: string;
  sizes: string;
  loading?: 'eager' | 'lazy';
};

const small = assetUrl('brand/akshaj-wordmark-352.webp');
const large = assetUrl('brand/akshaj-wordmark-704.webp');

export default function Wordmark({ className = '', sizes, loading = 'eager' }: Props) {
  return <img className={`wordmark ${className}`} src={small} srcSet={`${small} 352w, ${large} 704w`}
    sizes={sizes} width={704} height={198} alt="" decoding="async" loading={loading} />;
}
