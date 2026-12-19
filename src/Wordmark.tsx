import { assetUrl } from './assets';
import './brand.css';

export type BrandTone = 'amber' | 'violet';

type Props = {
  className?: string;
  loading?: 'eager' | 'lazy';
  tone?: BrandTone;
  variant?: 'titanium' | 'navigation' | 'monogram';
};

const artwork = {
  titanium: { prefix: 'akshaj', suffix: '', width: 1684, height: 530 },
  navigation: { prefix: 'akshaj', suffix: '-nav', width: 1790, height: 530 },
  monogram: { prefix: 'ak', suffix: '', width: 232, height: 144 },
};

export default function Wordmark({ className = '', loading = 'eager', tone = 'amber', variant = 'titanium' }: Props) {
  const { prefix, suffix, width, height } = artwork[variant];
  return <img className={`wordmark ${className}`} src={assetUrl(`brand/${prefix}-${tone}${suffix}.svg`)}
    width={width} height={height} alt="" decoding="async" loading={loading} />;
}
