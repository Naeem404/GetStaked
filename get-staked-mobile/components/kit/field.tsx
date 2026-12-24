import { useState, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { color, font } from '@/constants/design';
import { Body } from './text';

interface Props extends TextInputProps {
  label: string;
  /** Said after the label, in lighter type. */
  aside?: string;
  /** Goes at the right-hand end of the label's line. */
  end?: ReactNode;
  error?: string;
  password?: boolean;
  /** Leaves the label to screen readers, when the screen's title already says it. */
  hideLabel?: boolean;
  /** Joined on to either side of the box. */
  before?: ReactNode;
  after?: ReactNode;
  inputRef?: Ref<TextInput>;
}

export function Field({
  label,
  aside,
  end,
  error,
  password,
  hideLabel,
  before,
  after,
  inputRef,
  style,
  ...input
}: Props) {
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  const joined = !!(before || after);

  return (
    <View style={{ marginBottom: 10 }}>
      {!hideLabel && (
        <View style={styles.label}>
          <Body weight="semi">
            {label}
            {aside ? <Body> {aside}</Body> : null}
          </Body>
          {typeof end === 'string' ? <Body>{end}</Body> : end}
        </View>
      )}
      <View style={joined && { flexDirection: 'row' }}>
        {before}
        <TextInput
          ref={inputRef}
          accessibilityLabel={aside ? `${label} ${aside}` : label}
          accessibilityHint={error || (typeof end === 'string' ? end : undefined)}
          aria-invalid={!!error}
          secureTextEntry={password && !shown}
          maxFontSizeMultiplier={1.4}
          selectionColor={color.ink}
          {...input}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={[
            styles.input,
            joined && { flex: 1, minWidth: 0 },
            input.multiline && styles.tall,
            style,
            password && { paddingRight: 76 },
            !!error && { borderColor: color.errorLine },
            focused && styles.focused,
          ]}
        />
        {after}
        {password && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={shown ? 'Hide password' : 'Show password'}
            onPress={() => setShown(!shown)}
            style={styles.show}
          >
            <Body weight="semi">{shown ? 'Hide' : 'Show'}</Body>
          </Pressable>
        )}
      </View>
      {!!error && (
        <Body
          size={15}
          weight="semi"
          tint={color.error}
          accessibilityLiveRegion="polite"
          role="alert"
          style={{ marginTop: 4 }}
        >
          {error}
        </Body>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 },
  input: {
    height: 50,
    paddingHorizontal: 14,
    paddingVertical: 0,
    borderWidth: 2,
    borderColor: color.ink,
    borderRadius: 0,
    backgroundColor: color.white,
    color: color.ink,
    fontFamily: font.medium,
    fontSize: 17,
  },
  tall: { height: 78, paddingVertical: 11, lineHeight: 23, textAlignVertical: 'top' },
  focused: { zIndex: 1, outlineWidth: 3, outlineStyle: 'solid', outlineColor: color.amber, outlineOffset: 2 },
  show: {
    position: 'absolute',
    right: 2,
    top: 2,
    height: 46,
    minWidth: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
