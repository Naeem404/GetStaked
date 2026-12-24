import { color } from '@/constants/design';
import { Body } from './text';

/** A problem, said near the button that caused it. */
export const Problem = ({ children }: { children: string }) =>
  children ? (
    <Body
      size={15}
      weight="semi"
      tint={color.error}
      role="alert"
      accessibilityLiveRegion="polite"
      style={{ marginBottom: 10 }}
    >
      {children}
    </Body>
  ) : null;
