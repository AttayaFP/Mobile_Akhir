import { moderateScale } from './responsive';

export const theme = {
  colors: {
    primary: '#D946EF', // Magenta/Pink
    secondary: '#F0ABFC', // Lighter pink
    background: '#FDF4FF',
    white: '#FFFFFF',
    text: '#1F2937',
    textLight: '#6B7280',
    border: '#E5E7EB',
    error: '#EF4444',
  },
  spacing: {
    xs: moderateScale(4),
    sm: moderateScale(8),
    md: moderateScale(16),
    lg: moderateScale(24),
    xl: moderateScale(32),
  },
  borderRadius: {
    sm: moderateScale(8),
    md: moderateScale(12),
    lg: moderateScale(20),
    xl: moderateScale(30),
  },
};
