import { Image } from 'expo-image';
import { View } from 'react-native';
import { Face, FACE_NAMES, type FaceName } from '@/components/drawings/faces';
import { color } from '@/constants/design';
import { Title } from './text';

const TINTS = [color.peach, '#BFE1F7', color.amber, '#CFEBDB'];

// A drawn face is saved in the profile's picture field as "face:maya".
const FACE = 'face:';
export const faceUri = (who: FaceName) => FACE + who;
export const faceOf = (uri: string | null | undefined) =>
  uri?.startsWith(FACE) ? FACE_NAMES.find((who) => faceUri(who) === uri) : undefined;

interface Props {
  name: string;
  uri?: string | null;
  size: number;
  /** The colour behind it. */
  back?: string;
}

/** Someone's face or picture, or their first letter when they haven't picked one. */
export function Avatar({ name, uri, size, back }: Props) {
  const round = { width: size, height: size, borderRadius: size / 2, overflow: 'hidden' as const };
  const face = faceOf(uri);
  if (face) return <Face who={face} size={size} back={back} />;
  if (uri && !uri.startsWith(FACE)) return <Image source={{ uri }} style={round} contentFit="cover" />;
  const letter = [...name.trim()][0]?.toUpperCase() ?? '?';
  return (
    <View
      style={[
        round,
        {
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: back ?? TINTS[letter.charCodeAt(0) % TINTS.length],
        },
      ]}
    >
      <Title size={size * 0.56} leading={1.1} heading={false} maxFontSizeMultiplier={1}>
        {letter}
      </Title>
    </View>
  );
}
